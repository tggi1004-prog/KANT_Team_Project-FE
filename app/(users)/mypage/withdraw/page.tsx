import AccountPage from "../_components/AccountPage";

// 내 정보 수정에서 인증했더라도 탈퇴하려면 별도로 비밀번호를 확인해야 한다.
export default function WithdrawPage() {
  return <AccountPage purpose="withdraw" />;
}
