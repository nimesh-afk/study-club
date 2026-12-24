import type { Metadata } from "next";
import { joinMetadata, JoinPage } from "../join-page";

export const metadata: Metadata = joinMetadata;

// Where a friend's invite link goes.
export default async function InvitedPage({ params }: PageProps<"/join/[code]">) {
  return <JoinPage code={(await params).code} />;
}
