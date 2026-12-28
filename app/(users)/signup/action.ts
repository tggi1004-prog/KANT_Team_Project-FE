// 서버에서 실행되는 Server Action으로 지정
"use server";

// 닉네임 중복 확인을 위한 DB 연결
import { pool } from "@/lib/db";

// Supabase 인증 기능을 사용하기 위한 서버 클라이언트 생성 함수
import { createSupabaseClient } from "@/lib/supabase";

// 회원가입 성공 후 페이지 이동에 사용
import { redirect } from "next/navigation";

// 비밀번호 최소 길이를 상수로 관리
const MIN_PASSWORD_LENGTH = 8;

// 회원가입 요청을 처리하는 서버 액션
export async function createMember(
  _prev: string, // useActionState에서 전달받는 이전 처리 결과
  formData: FormData, // 회원가입 폼에서 전달받은 입력 데이터
): Promise<string> {
  // 입력값이 문자열인지 확인하는 내부 함수
  // 필드가 누락되거나 파일이 전달되면 빈 문자열로 처리
  const getText = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" ? value : "";
  };

  // 닉네임 앞뒤 공백 제거
  const nickname = getText("nickname").trim();

  // 이메일 앞뒤 공백 제거
  const email = getText("email").trim();

  // 비밀번호는 공백도 입력값의 일부이므로 원본 그대로 사용
  const pwd = getText("pwd");
  const pwdConfirm = getText("pwdConfirm");

  // 필수 입력값 중 하나라도 비어 있으면 회원가입 중단

  // 필수 입력값을 개별적으로 검사
  if (!nickname) return "닉네임을 입력하세요.";
  if (!email) return "이메일을 입력하세요.";
  if (!pwd) return "비밀번호를 입력하세요.";
  if (!pwdConfirm) return "비밀번호 확인을 입력하세요.";

  // 비밀번호 일치 여부를 길이보다 먼저 검사
  if (pwd !== pwdConfirm) {
    return "비밀번호가 일치하지 않습니다.";
  }

  // 닉네임 최대 20자 제한
  // Array.from()을 사용하여 유니코드 코드 포인트 단위로 길이 계산
  if (Array.from(nickname).length > 20) {
    return "닉네임은 20자 이내로 입력하세요.";
  }

  // 정규표현식을 사용하여 기본 이메일 형식 검증
  // 공백을 허용하지 않고 @와 도메인의 점(.) 포함 여부 확인
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "올바른 이메일 형식을 입력하세요.";
  }

  // 비밀번호가 최소 길이(8자)를 충족하는지 확인
  if (Array.from(pwd).length < MIN_PASSWORD_LENGTH) {
    return `비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상 입력하세요.`;
  }

  // 입력 검사를 모두 통과한 경우에만 외부 인증 서버에 가입을 요청한다.
  try {
    // 탈퇴하지 않은 회원 중 동일한 닉네임이 있는지 확인
    // 인증 계정을 생성하기 전에 검사한다. 동시에 들어오는 가입 요청까지 막으려면 DB의 중복 제한이 필요하다.
    const nicknameResult = await pool.query(
      `SELECT 1
     FROM public.profiles
     WHERE nickname = $1
       AND deleted_at IS NULL
     LIMIT 1`,
      [nickname],
    );

    // 중복 닉네임이 존재하면 회원가입 중단
    if (nicknameResult.rows.length > 0) {
      return "이미 사용중인 닉네임입니다.";
    }

    // Supabase 서버 클라이언트 생성
    const supabase = await createSupabaseClient();

    // Supabase Auth를 통해 회원가입 요청
    // 이메일과 비밀번호를 전달하고 비밀번호 해시 처리는 Supabase에서 수행
    // 닉네임은 사용자 메타데이터에 저장하여 DB 트리거에서 사용
    // 트리거가 public.profiles에 회원 프로필을 자동 생성
    const { data, error } = await supabase.auth.signUp({
      email,
      password: pwd,
      // 권한은 전달하지 않고 프로필 생성에 필요한 닉네임만 메타데이터에 넣는다.
      options: { data: { nickname } },
    });

    // Supabase에서 이메일 중복 관련 오류를 반환한 경우 처리
    if (
      error?.code === "user_already_exists" ||
      error?.code === "email_exists"
    ) {
      return "이미 가입된 이메일입니다.";
    }

    // 이메일 중복 이외의 회원가입 오류 처리
    if (error) return "회원가입에 실패했습니다.";

    // 회원가입 요청 후 로그인 세션이 발급되지 않은 경우
    // 이메일 인증이 필요할 수 있으므로 인증 안내 메시지 반환
    if (!data.session) {
      return "이메일을 확인해 회원가입 인증을 진행해 주세요.";
    }
    const { error: logoutError } = await supabase.auth.signOut({
      scope: "local",
    });
    if (logoutError) {
      return "회원가입 후 세션 종료에 실패했습니다.";
    }
  } catch {
    // 네트워크 연결 실패 등 예상하지 못한 예외 처리
    return "회원가입에 실패했습니다.";
  }
  redirect("/login");
}
