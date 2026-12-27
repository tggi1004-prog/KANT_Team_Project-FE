import "server-only";
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMyPageAccount } from "@/app/(users)/mypage/requireMember";
import { pool } from "@/lib/db";
import { withdrawMember } from "@/lib/members";
import { createSupabaseClient } from "@/lib/supabase";

export type Purpose = "profile" | "withdraw";
export type AccountAction = (
  form: FormData,
) => Promise<{ error?: string; success?: string; expired?: boolean }>;

// 비밀번호 확인용 세션은 현재 브라우저의 로그인 쿠키와 분리한다.
export async function checkPassword(id: string, email: string, password: string) {
  const verifier = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    },
  );
  const { data, error } = await verifier.auth.signInWithPassword({ email, password });
  if (error || !data.session) return false;
  // 확인용 클라이언트가 새로 만든 세션만 종료한다. 기존 로그인 세션은 유지된다.
  await verifier.auth.signOut({ scope: "local" });
  return data.user.id === id;
}

function value(form: FormData, key: string) {
  const field = form.get(key);
  return typeof field === "string" ? field : "";
}

// 이 함수 자체는 외부에 공개하지 않는다. 재인증 성공 후에만 실행 권한을 발급한다.
export function makeAccountAction(id: string, session: string, purpose: Purpose): AccountAction {
  // 확인 후 5분 동안만 저장을 허용한다. 시간이 지나면 다음 요청에서 비밀번호를 다시 받는다.
  const expires = Date.now() + 5 * 60 * 1000;

  return async function submitAccount(form: FormData) {
    "use server";
    // Next.js가 보관한 발급 시점의 계정·세션·작업 범위를 현재 요청과 비교한다.
    const account = await requireMyPageAccount();
    const supabase = await createSupabaseClient();
    const { data } = await supabase.auth.getClaims();
    if (
      account.member.id !== id ||
      data?.claims.session_id !== session ||
      Date.now() >= expires
    ) {
      return {
        expired: true,
        error: "본인 확인 시간이 지났어요. 비밀번호를 다시 입력해 주세요.",
      };
    }

    /*
     * 팀 논의 후 /mypage/deactivate 화면과 재인증 목적에 deactivate를 추가한다.
     * 로그인 차단 및 복구 정책과 별도 상태 저장 방식이 정해질 때까지 실행하지 않는다.
     * 회원 ID는 위에서 재인증한 본인으로 제한하며 deleted_at과 탈퇴 함수는 사용하지 않는다.
     *
     * if (purpose === "deactivate") {
     *   if (account.member.role !== "user" || form.get("confirmed") !== "deactivate") {
     *     return { error: "본인 계정의 비활성화 여부를 확인해 주세요." };
     *   }
     *   await deactivateOwnAccount(id);
     *   await supabase.auth.signOut({ scope: "local" });
     *   redirect("/");
     * }
     */
    if (purpose === "withdraw") {
      if (form.get("confirmed") !== "withdraw") return { error: "안내 내용을 확인해 주세요." };
      try {
        // 기존 탈퇴 함수가 deleted_at을 기록하고 닉네임과 DB 장바구니를 정리한다. 주문 기록은 유지된다.
        await withdrawMember(id);
      } catch {
        return { error: "탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요." };
      }
      // 탈퇴한 회원은 프로필 검증에서도 차단한다.
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error)
        return { error: "탈퇴는 완료됐지만 로그아웃에 실패했어요. 다시 로그아웃해 주세요." };
      revalidatePath("/mypage", "layout");
      redirect("/");
    }

    const field = form.get("field");
    if (field === "nickname") {
      const nickname = value(form, "nickname").trim();
      if (!nickname || Array.from(nickname).length > 20)
        return { error: "닉네임은 1~20자로 입력해 주세요." };
      if (nickname === account.member.nickname)
        return { error: "현재와 다른 닉네임을 입력해 주세요." };
      try {
        // 다른 정상 회원과 중복되지 않는 경우에만 본인의 닉네임을 변경한다.
        // 본인과 탈퇴 회원을 제외해 다른 회원이 사용 중인 닉네임만 중복으로 판단한다.
        const result = await pool.query(
          `UPDATE public.profiles SET nickname = $2 WHERE id = $1 AND deleted_at IS NULL
             AND NOT EXISTS (SELECT 1 FROM public.profiles
               WHERE id <> $1 AND nickname = $2 AND deleted_at IS NULL)`,
          [id, nickname],
        );
        if (!result.rowCount) return { error: "이미 사용중인 닉네임입니다." };
      } catch {
        return { error: "닉네임을 저장하지 못했어요." };
      }
      revalidatePath("/mypage", "layout");
      return { success: "닉네임을 저장했어요." };
    }

    if (field === "password") {
      const current = value(form, "current");
      const password = value(form, "password");
      if (!current || !account.email) return { error: "현재 비밀번호를 입력해 주세요." };
      if (Array.from(password).length < 8) return { error: "비밀번호는 8자 이상 입력하세요." };
      if (password !== value(form, "confirm"))
        return { error: "새 비밀번호가 일치하지 않습니다." };
      if (current === password) return { error: "현재와 다른 비밀번호를 입력해 주세요." };
      // 정보 화면 진입 후에도 비밀번호 변경 시에는 현재 비밀번호를 한 번 더 확인한다.
      if (!(await checkPassword(id, account.email, current)))
        return { error: "현재 비밀번호를 확인해 주세요." };
      // 이메일 등 다른 입력값은 인증 서버에 전달하지 않는다.
      const { error } = await supabase.auth.updateUser({ password, current_password: current });
      if (error)
        return { error: "비밀번호를 변경하지 못했어요. 다시 로그인한 후 시도해 주세요." };
      return { success: "비밀번호를 변경했어요. 다시 확인해 주세요.", expired: true };
    }
    return { error: "변경할 항목을 확인해 주세요." };
  };
}

export async function verifyAccount(purpose: Purpose, form: FormData) {
  "use server";
  const account = await requireMyPageAccount();
  const password = form.get("password");
  if (
    typeof password !== "string" ||
    !password ||
    !account.email ||
    (purpose !== "profile" && purpose !== "withdraw")
  ) {
    return { error: "로그인 정보와 비밀번호를 확인해 주세요." };
  }

  try {
    const supabase = await createSupabaseClient();
    const { data } = await supabase.auth.getClaims();
    // 같은 회원이라도 다시 로그인하면 세션 ID가 달라져 이전 화면에서 받은 권한을 사용할 수 없다.
    const session = data?.claims.session_id;
    if (!session || data.claims.sub !== account.member.id)
      return { error: "다시 로그인해 주세요." };
    if (!(await checkPassword(account.member.id, account.email, password))) {
      return { error: "비밀번호를 확인해 주세요." };
    }
    // 확인된 화면에서만 쓸 수 있는 서버 액션을 전달한다. 비밀번호는 보관하지 않는다.
    return { action: makeAccountAction(account.member.id, session, purpose) };
  } catch {
    return { error: "본인 확인에 실패했어요. 잠시 후 다시 시도해 주세요." };
  }
}
