import type { GetServerSideProps } from "next";

export const requireUser: GetServerSideProps = async ({ req, res }) => {
  res.setHeader("Cache-Control", "private, no-store");
  try {
    const api = process.env.MARKETING_API_URL ?? "http://127.0.0.1:8011/api";
    const response = await fetch(`${api}/auth/me`, {
      headers: {
        Accept: "application/json",
        Cookie: req.headers.cookie ?? "",
      },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (response.ok) {
      const data = await response.json();
      if (data?.user?.email && data?.user?.name) {
        return { props: { user: data.user } };
      }
    }
  } catch {
    // A closed connection never exposes a protected page.
  }

  return {
    redirect: { destination: "/login", permanent: false },
  };
};
