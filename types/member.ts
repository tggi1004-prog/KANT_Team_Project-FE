// public.profiles 조회 결과의 타입이다. 이메일과 비밀번호는 Supabase Auth가 관리한다.
export type Member = {
  // auth.users와 프로필이 공유하는 UUID를 문자열로 받는다.
  id: string;
  // 프로필에 표시할 닉네임은 DB에서 1~20자로 제한한다.
  nickname: string;
  // DB의 권한 제약과 동일하게 일반 회원과 관리자만 허용한다.
  role: "user" | "admin";
  // 활성 회원은 null이고 탈퇴하면 처리 시각이 기록된다.
  deleted_at: Date | null;
  // pg가 가입 시각을 Date로 반환하므로 표시할 때 시간대를 지정한다.
  created_at: Date;
};
