import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { UserRound, Camera, Trash2, ArrowLeft, Save, Lock, Loader2, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../services/api";
import useAuthStore from "../../store/authStore";
import "./EditProfilePage.css";

export default function EditProfilePage() {
    const updateUser = useAuthStore(s => s.updateUser);
    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState({ name: "", phone: "" });
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);
    const [imageFailed, setImageFailed] = useState(false);
    const fileInput = useRef(null);
    const lock = useRef(false);
    const acceptProfile = user => {
        if (!user || typeof user.name !== "string") throw new Error("Invalid profile response.");
        setProfile(user);
        setForm({ name: user.name, phone: user.phone || "" });
        updateUser(user);
    };
    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setError("");
        api.get("/profile", { signal: controller.signal }).then(({ data }) => {
            if (!controller.signal.aborted) acceptProfile(data.user);
        }).catch(err => {
            if (!controller.signal.aborted) setError(getErrorMessage(err));
        }).finally(() => {
            if (!controller.signal.aborted) setLoading(false);
        });
        return () => controller.abort();
    }, [retry]);
    const avatar = typeof profile?.avatar === "string" ? profile.avatar : profile?.avatar?.url;
    useEffect(() => setImageFailed(false), [avatar]);
    const run = async (action, request, message) => {
        if (lock.current) return;
        lock.current = true;
        setBusy(action);
        setError("");
        try {
            await request();
            try {
                const { data } = await api.get("/profile");
                acceptProfile(data.user);
                toast.success(message);
            } catch {
                setError("Change saved, but profile refresh failed. Reload your profile before making further changes.");
                setProfile(null);
            }
        } catch (err) {
            const message = getErrorMessage(err);
            setError(message);
            toast.error(message);
        } finally {
            lock.current = false;
            setBusy("");
        }
    };
    const save = e => {
        e.preventDefault();
        const name = form.name.trim();
        const phone = form.phone.trim();
        if (name.length < 2 || name.length > 50) return setError("Name must contain 2–50 characters.");
        if (phone && !/^[6-9]\d{9}$/.test(phone)) return setError("Enter a valid 10-digit Indian mobile number.");
        run("save", () => api.patch("/profile", { name, phone }), "Profile updated.");
    };
    const upload = e => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) return setError("Choose a JPG, PNG or WebP image up to 2 MB.");
        const body = new FormData();
        body.append("avatar", file);
        run("upload", () => api.post("/profile/avatar", body), "Profile picture updated.");
    };
    const disabled = Boolean(busy);
    const dirty = profile && (form.name !== profile.name || form.phone !== (profile.phone || ""));
    return <section className="ar-edit-profile">
        <div className="container ar-edit-profile-inner">
            <Link to="/account" className="ar-edit-back"><ArrowLeft size={18}/> Back to Account</Link>
            <header><span className="ar-edit-kicker"><UserRound size={16}/> YOUR PERSONAL SPACE</span><h1>Edit <span className="gradient-text">Profile.</span></h1><p>Manage your personal information and profile picture.</p></header>
            {error && <div className="ar-edit-error" role="alert"><AlertCircle size={20}/>{error}</div>}
            {loading ? <div className="ar-edit-card ar-edit-loading" role="status"><Loader2 className="ar-edit-spin"/> Loading profile...</div> : !profile ? <button className="btn btn-primary" onClick={() => setRetry(n => n + 1)}>Reload Profile</button> :
            <div className="ar-edit-grid">
                <aside className="ar-edit-card ar-edit-photo">
                    <div className="ar-edit-avatar">{avatar && !imageFailed ? <img src={avatar} alt="Profile" onError={() => setImageFailed(true)}/> : <span>{profile.name.trim().split(/\s+/).slice(0,2).map(s => s[0]).join("").toUpperCase()}</span>}</div>
                    <h2>{profile.name}</h2><p>{profile.email}</p>
                    <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} hidden/>
                    <button type="button" className="btn btn-primary" disabled={disabled || dirty} onClick={() => fileInput.current?.click()}>{busy === "upload" ? <Loader2 className="ar-edit-spin" size={18}/> : <Camera size={18}/>} Upload Picture</button>
                    <button type="button" className="btn btn-outline ar-edit-remove" disabled={disabled || dirty || !avatar} onClick={() => { if (window.confirm("Remove your profile picture?")) run("remove", () => api.delete("/profile/avatar"), "Profile picture removed."); }}><Trash2 size={17}/> Remove Picture</button>
                    <small>JPG, PNG or WebP • Maximum 2 MB</small>{dirty && <small>Save or reset your details before changing your picture.</small>}
                </aside>
                <form className="ar-edit-card ar-edit-form" onSubmit={save}>
                    <h2>Personal Information</h2><p>Keep your account details up to date.</p>
                    <label>Full Name<input className="form-input" autoComplete="name" value={form.name} maxLength={50} required disabled={disabled} onChange={e => setForm(f => ({...f, name:e.target.value}))}/></label>
                    <label>Email Address<div className="ar-edit-readonly"><input className="form-input" type="email" value={profile.email || ""} readOnly/><Lock size={17}/></div><small>Email changes are not currently supported.</small></label>
                    <label>Phone Number<input className="form-input" type="tel" autoComplete="tel-national" maxLength={10} value={form.phone} disabled={disabled} onChange={e => setForm(f => ({...f, phone:e.target.value}))} placeholder="10-digit mobile number"/></label>
                    <div className="ar-edit-actions"><button type="submit" className="btn btn-primary" disabled={disabled || !dirty}>{busy === "save" ? <Loader2 className="ar-edit-spin" size={18}/> : <Save size={18}/>} Save Changes</button><button type="button" className="btn btn-outline" disabled={disabled || !dirty} onClick={() => {setForm({name:profile.name,phone:profile.phone || ""});setError("");}}>Reset</button></div>
                </form>
            </div>}
        </div>
    </section>;
}
