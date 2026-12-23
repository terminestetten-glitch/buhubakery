/* Verbindig zur Datebank. Wird vom Shop und vom Admin bruucht.
   url und key stönd im Supabase-Dashboard under Project Settings > API Keys.
   De key isch de öffentlich (publishable): er dörf da stah. Was mer demit cha mache,
   bestimmt datenbank/shop.sql. NIE de "secret" oder "service_role" Schlüssel iitrage. */
const SHOP_DB = { url: "", key: "" };
