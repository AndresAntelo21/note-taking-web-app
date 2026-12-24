import { auth } from "../../../server/accounts.js";
export const ALL = ({ request }) => auth.handler(request);
