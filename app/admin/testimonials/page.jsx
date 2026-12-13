"use client";
import { useCallback, useEffect, useState } from "react";
import { useOwner } from "@/components/owner/useOwner";
import AdminShell from "@/components/admin/AdminShell";
import { Panel, Empty, Notice } from "@/components/admin/ui";
import { Plus, Camera, Eye, EyeOff, Trash2, Star, Quote } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

// Private page for the Paytoken team: add real words from real shop owners (with their
// permission) and choose which ones appear on the website.
export default function TestimonialsAdmin() {
  const user = useOwner();
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [f, setF] = useState({ personName: "", shopName: "", area: "", quote: "", rating: 5, approved: true });
  const [photo, setPhoto] = useState(null);
  const [msg, setMsg] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const api = useCallback(async (method, body, query = "") => {
    const { data } = await supabaseBrowser().auth.getSession();
    return fetch(`/api/testimonials${query}`, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token || ""}` },
      body: body ? JSON.stringify(body) : undefined,
    });
  }, []);

  const load = useCallback(async () => {
    const r = await api("GET");
    if (r.status === 403) return setError("This page is only for the Paytoken team.");
    if (!r.ok) return setError("Could not load.");
    setList((await r.json()).testimonials);
  }, [api]);
  useEffect(() => { if (user) load(); }, [user, load]);

  // Shrinks the photo on the phone (max 480 px, JPEG) so uploads are small and fast.
  const shrink = (file) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 480 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read photo"))), "image/jpeg", 0.85);
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => reject(new Error("Could not read photo"));
    img.src = URL.createObjectURL(file);
  });

  const uploadPhoto = async (id, file) => {
    const { data } = await supabaseBrowser().auth.getSession();
    const blob = await shrink(file);
    const r = await fetch(`/api/testimonials/photo?id=${id}`, {
      method: "POST", headers: { "Content-Type": "image/jpeg", Authorization: `Bearer ${data.session?.access_token || ""}` }, body: blob,
    });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "Photo upload failed");
  };

  const add = async (e) => {
    e.preventDefault();
    const r = await api("POST", f);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg(j.error || "Could not save");
    try { if (photo && j.id) await uploadPhoto(j.id, photo); } catch (err) { setMsg(`Saved, but ${err.message}`); load(); return; }
    setF({ personName: "", shopName: "", area: "", quote: "", rating: 5, approved: true });
    setPhoto(null);
    e.target.reset();
    setMsg(f.approved ? "Saved and showing on the website (it can take up to a minute to appear)." : "Saved, hidden. Tap \"Show on website\" when it's ready.");
    load();
  };
  const changePhoto = async (t, file) => {
    if (!file) return;
    try { await uploadPhoto(t.id, file); setMsg("Photo updated."); } catch (err) { setMsg(err.message); }
    load();
  };
  const toggle = async (t) => { await api("PATCH", { id: t.id, approved: !t.approved }); load(); };
  const remove = async (t) => { if (confirm(`Delete the quote from ${t.person_name}?`)) { await api("DELETE", null, `?id=${t.id}`); load(); } };

  return (
    <AdminShell title="Testimonials" subtitle="Real words from real shop owners, shown on the website. Ask their permission first, including for the photo.">
      {error && <Notice tone="error">{error}</Notice>}
      {msg && <Notice tone={/could|fail|short|needed/i.test(msg) ? "error" : "ok"}>{msg}</Notice>}
      {!error && (
        <Panel title="Add a testimonial" icon={Plus}>
          <form onSubmit={add} className="ad-form">
            <label>Owner&apos;s name<input required minLength={2} maxLength={60} value={f.personName} onChange={set("personName")} /></label>
            <label>Shop name<input required minLength={2} maxLength={80} value={f.shopName} onChange={set("shopName")} /></label>
            <label>Area<input maxLength={60} value={f.area} onChange={set("area")} placeholder="e.g. Ameerpet, Hyderabad" /></label>
            <label>Rating<select value={f.rating} onChange={(e) => setF({ ...f, rating: Number(e.target.value) })}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? "s" : ""}</option>)}</select></label>
            <label>Owner&apos;s photo (optional)<input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} style={{ paddingTop: 6 }} /></label>
            <label className="full">What they said<textarea required minLength={10} maxLength={400} rows={3} value={f.quote} onChange={set("quote")} /></label>
            <label className="full check"><input type="checkbox" checked={f.approved} onChange={(e) => setF({ ...f, approved: e.target.checked })} /> Show on the website now</label>
            <div className="ad-form-actions"><button className="ad-btn primary"><Plus size={16} /> Add testimonial</button></div>
          </form>
        </Panel>
      )}
      <Panel title={`${(list || []).length} testimonial${(list || []).length === 1 ? "" : "s"}`} icon={Quote}>
        <div style={{ margin: "-14px -16px" }}>
          {list && list.length === 0 && <Empty icon={Quote} title="No testimonials yet">Until you add one, the website shows “Be one of the first shops in your area”.</Empty>}
          {(list || []).map((t) => (
            <div key={t.id} className="ad-row">
              <div className="ad-row-head">
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  {t.photo_url ? <img src={t.photo_url} alt="" className="ad-avatar" /> : <span className="ad-avatar">{t.person_name[0]}</span>}
                  <div>
                    <div className="ad-row-title">{t.person_name}</div>
                    <div className="ad-row-sub"><span>{t.shop_name}{t.area ? `, ${t.area}` : ""}</span>
                      <span className="ad-stars" aria-label={`${t.rating || 5} stars`}>{Array.from({ length: t.rating || 5 }, (_, i) => <Star key={i} size={14} fill="currentColor" strokeWidth={0} />)}</span></div>
                  </div>
                </div>
                <span className={`ad-badge tone-${t.approved ? "green" : "gray"}`}>{t.approved ? "On website" : "Hidden"}</span>
              </div>
              <p style={{ margin: 0 }}>“{t.quote}”</p>
              <div className="ad-actions">
                <button className={`ad-btn small${t.approved ? "" : " success"}`} onClick={() => toggle(t)}>{t.approved ? <><EyeOff size={14} /> Hide from website</> : <><Eye size={14} /> Show on website</>}</button>
                <label className="ad-btn small" style={{ cursor: "pointer" }}><Camera size={14} /> {t.photo_url ? "Change photo" : "Add photo"}
                  <input type="file" accept="image/*" hidden onChange={(e) => changePhoto(t, e.target.files?.[0])} /></label>
                <button className="ad-btn small danger" onClick={() => remove(t)}><Trash2 size={14} /> Delete</button>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </AdminShell>
  );
}
