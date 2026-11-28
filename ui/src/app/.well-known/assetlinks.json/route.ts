import { NextResponse } from "next/server";

export async function GET() {
  const pkg = (process.env.NEXT_PUBLIC_ANDROID_PACKAGE || "com.darktolight.app").trim();
  const rawSha = (process.env.NEXT_PUBLIC_ANDROID_SHA256 || "").trim();
  const fingerprints = rawSha
    ? rawSha.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  if (fingerprints.length === 0) {
    return NextResponse.json([], { status: 200 });
  }

  return NextResponse.json([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: pkg,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ]);
}
