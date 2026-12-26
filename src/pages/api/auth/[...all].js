import { auth } from "../../../server/accounts.js";
export const ALL = ({ request }) =>
  auth
    ? auth.handler(request)
    : Response.json(
        { message: "Accounts are not configured. Use guest mode." },
        { status: 503 },
      );
