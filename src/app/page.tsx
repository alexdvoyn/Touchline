import { redirect } from "next/navigation";
import { getSession } from "@/modules/auth/session";

export default async function Home() {
  const s = await getSession();
  redirect(!s ? "/login" : s.role === "PLAYER" ? "/player" : "/dashboard");
}
