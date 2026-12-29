import { UserDetailScreen } from "@/screens/user-detail/UserDetailScreen";

export default async function UserDetailRoute({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  return <UserDetailScreen userId={id} initialTab={tab === "journey" ? "journey" : "overview"} />;
}
