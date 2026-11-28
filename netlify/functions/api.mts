import type { Config, Context } from "@netlify/functions";
import { getUser } from "@netlify/identity";
import { getDatabase } from "@netlify/database";
const db = getDatabase();
const json = (data: unknown, status = 200) => Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export default async (req: Request, context: Context) => {
  const user = await getUser();
  if (!user) return json({error:"Faça login para continuar."},401);
  const roles = Array.isArray(user.roles) ? user.roles : [];
  const profileRows = await db.sql`SELECT id,email,full_name,role FROM profiles WHERE auth_user_id=${user.id} LIMIT 1`;
  const profile = profileRows[0] as {id:string;email:string;full_name:string;role:"empresa"|"motoboy"}|undefined;
  if (!profile || !roles.includes(profile.role)) return json({error:"Conta ainda não provisionada. Confirme seu e-mail e entre novamente."},403);
  const path = new URL(req.url).pathname;
  if (path === "/api/me" && req.method === "GET") {
    return json({id:profile.id,email:profile.email,name:profile.full_name,role:profile.role});
  }
  if (path === "/api/couriers" && req.method === "GET") {
    if (profile.role !== "empresa") return json({error:"Acesso não permitido."},403);
    return json(await db.sql`SELECT id,full_name AS name FROM profiles WHERE role='motoboy' ORDER BY full_name ASC`);
  }
  if (path === "/api/deliveries" && req.method === "GET") {
    const rows = profile.role === "empresa"
      ? await db.sql`SELECT d.id,d.customer_name,d.destination,d.distance_km,d.status,d.created_at,d.courier_id,p.full_name AS courier_name
        FROM deliveries d LEFT JOIN profiles p ON p.id=d.courier_id
        WHERE d.company_id=${profile.id} ORDER BY d.created_at DESC LIMIT 250`
      : await db.sql`SELECT d.id,d.customer_name,d.destination,d.distance_km,d.status,d.created_at,d.courier_id,p.full_name AS courier_name
        FROM deliveries d LEFT JOIN profiles p ON p.id=d.courier_id
        WHERE d.courier_id=${profile.id} ORDER BY d.created_at DESC LIMIT 250`;
    return json(rows);
  }
  if (path === "/api/deliveries" && req.method === "POST") {
    if (profile.role !== "empresa") return json({error:"Somente empresas podem criar pedidos."},403);
    const body = await req.json().catch(()=>null) as {customer_name?:string;destination?:string;distance_km?:number;courier_id?:string|null}|null;
    const customer = String(body?.customer_name??"").trim().slice(0,120);
    const destination = String(body?.destination??"").trim().slice(0,240);
    const km = Number(body?.distance_km);
    const courierId = body?.courier_id || null;
    if (!customer || !destination || !Number.isFinite(km) || km<=0 || km>100) return json({error:"Confira cliente, endereço e distância (até 100 km)."},400);
    if (courierId) {
      const match = await db.sql`SELECT id FROM profiles WHERE id=${courierId} AND role='motoboy' LIMIT 1`;
      if (!match.length) return json({error:"Motoboy não encontrado."},400);
    }
    const inserted = await db.sql`INSERT INTO deliveries(company_id,courier_id,customer_name,destination,distance_km)
      VALUES (${profile.id},${courierId},${customer},${destination},${km}) RETURNING id`;
    return json({id:inserted[0]?.id},201);
  }
  const deliveryId = context.params.id;
  if (path.startsWith("/api/deliveries/") && deliveryId && req.method === "PATCH") {
    const body = await req.json().catch(()=>null) as {status?:string}|null;
    const status = body?.status;
    const allowed = profile.role === "empresa" ? ["pending","on_route","completed","cancelled"] : ["on_route","completed"];
    if (!status || !allowed.includes(status)) return json({error:"Status inválido para este perfil."},400);
    const changed = await db.sql`UPDATE deliveries SET status=${status},updated_at=NOW(),
      delivered_at=CASE WHEN ${status}='completed' THEN NOW() ELSE delivered_at END
      WHERE id=${deliveryId} AND (company_id=${profile.id} OR courier_id=${profile.id}) RETURNING id`;
    if (!changed.length) return json({error:"Entrega não encontrada ou sem permissão."},404);
    return json({success:true});
  }
  return json({error:"Rota não encontrada."},404);
};
export const config: Config = {path:["/api/me","/api/couriers","/api/deliveries","/api/deliveries/:id"]};