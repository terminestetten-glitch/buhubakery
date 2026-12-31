/* Alles, wo mit de Datebank redt. admin.js weiss nüt vo Supabase. */
const daten = (() => {
  if (!SHOP_DB.url) return null;
  const db = supabase.createClient(SHOP_DB.url, SHOP_DB.key, { auth: { experimental: { passkey: true } } });
  // Jedi Antwort chunt als { data, error }. En Fehler wird gworfe, dass er nie verlore gaht.
  const ok = async (request) => {
    const { data, error } = await request;
    if (error) throw error;
    return data;
  };
  const changed = async (request) => {
    const rows = await ok(request);
    if (!rows.length) throw new Error("nothing_changed");
    return rows[0];
  };
  return {
    session: async () => (await ok(db.auth.getSession())).session,
    isAdmin: () => ok(db.rpc("shop_is_admin")),
    passkeyLogin: () => ok(db.auth.signInWithPasskey()),
    passwordLogin: (email, password) => ok(db.auth.signInWithPassword({ email, password })),
    logout: () => db.auth.signOut({ scope: "local" }),
    passkeys: () => ok(db.auth.passkey.list()),
    addPasskey: () => ok(db.auth.registerPasskey()),
    removePasskey: (id) => ok(db.auth.passkey.delete({ passkeyId: id })),
    openOrders: () => ok(db.from("shop_orders").select("*").in("status", ["new", "confirmed"]).order("created_at")),
    pastOrders: () => ok(db.from("shop_orders").select("*").in("status", ["done", "cancelled"]).order("created_at", { ascending: false }).limit(100)),
    // Nur ändere, wenn d'Bstellig no so isch, wie mer si gseht: susch het es anders Grät scho öppis gmacht
    updateOrder: (id, patch, was) => changed(db.from("shop_orders").update(patch).eq("id", id).eq("status", was.status).eq("paid", was.paid).select()),
    deleteOrder: (id) => changed(db.from("shop_orders").delete().eq("id", id).select()),
    settings: async () => (await ok(db.from("shop_settings").select("data").eq("id", 1).single())).data,
    saveSettings: (data) => changed(db.from("shop_settings").update({ data, updated_at: new Date().toISOString() }).eq("id", 1).select()),
    // Adrässe, TWINT-Nummere und Haken vom Back-Tisch: liist nur de Admin
    private: async () => (await ok(db.from("shop_private").select("data").eq("id", 1).single())).data,
    savePrivate: (data) => changed(db.from("shop_private").update({ data, updated_at: new Date().toISOString() }).eq("id", 1).select()),
    recipes: () => ok(db.from("shop_recipes").select("*").order("id")),
    saveRecipe: (id, data) => changed(id ? db.from("shop_recipes").update({ ...data, updated_at: new Date().toISOString() }).eq("id", id).select() : db.from("shop_recipes").insert(data).select()),
    deleteRecipe: (id) => changed(db.from("shop_recipes").delete().eq("id", id).select()),
  };
})();
