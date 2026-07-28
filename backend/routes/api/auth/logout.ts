import { Handlers } from "$fresh/server.ts";
import { verifyJWT, invalidateToken } from "../../../../utils/auth.ts";

export const handler: Handlers = {
  async POST(req) {
    const cookies = req.headers.get("cookie") || "";
    const tokenMatch = cookies.match(/auth_token=([^;]+)/);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (token) {
      invalidateToken(token);
    }

    return new Response(
      JSON.stringify({ message: "Logged out" }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Set-Cookie":
            "auth_token=; Path=/; HttpOnly; Max-Age=0; SameSite=Strict",
        },
      },
    );
  },
};
