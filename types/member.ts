export type Member = {
  id: string;
  nickname: string;
  role: "user" | "admin";
  deleted_at: Date | null;
  created_at: Date;
};
