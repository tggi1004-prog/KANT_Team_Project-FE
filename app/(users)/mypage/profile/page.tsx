import AccountPage from "../_components/AccountPage";

// 내 정보 수정용으로 재인증하면 닉네임과 비밀번호를 각각 변경할 수 있다.
export default function ProfilePage() {
  return <AccountPage purpose="profile" />;
}
