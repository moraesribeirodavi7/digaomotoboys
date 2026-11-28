import type { UserSignupEvent } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
const db = getDatabase();
export default {
  async userSignup(event: UserSignupEvent) {
    const metadata = event.user.userMetadata ?? {};
    const requestedRole = metadata.account_type;
    if (requestedRole !== "empresa" && requestedRole !== "motoboy") return event.deny();
    const role = requestedRole;
    const fullName = String(metadata.full_name ?? "").trim().slice(0,120);
    const email = String(event.user.email ?? "").trim().toLowerCase();
    if (!fullName || !email || !event.user.id) return event.deny();
    await db.sql`INSERT INTO profiles (auth_user_id,email,full_name,role)
      VALUES (${event.user.id},${email},${fullName},${role})
      ON CONFLICT (auth_user_id) DO NOTHING`;
    return {user:{...event.user,appMetadata:{...event.user.appMetadata,roles:[role]}}};
  }
};