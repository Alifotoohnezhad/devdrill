"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  Download,
  Globe,
  Lock,
  LogOut,
  Moon,
  ShieldAlert,
  Sun,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { ENGINEERING_DOMAINS } from "@/config/domains";
import { useApp } from "@/components/providers/app-providers";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { getLocalizedErrorMessage } from "@/lib/i18n/errors";
import { changePasswordSchema, resolveValidationErrorCode } from "@/validators";
import type { DomainId, UserProfileDTO } from "@/types";
import { cn } from "@/lib/utils";

export function SettingsView({ initialUser }: { initialUser: UserProfileDTO }) {
  const router = useRouter();
  const { locale, setLocale, theme, setTheme, dict, patchUser, setUser, toast } =
    useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(initialUser.name);
  const [primaryDomain, setPrimaryDomain] = useState<DomainId>(
    initialUser.primaryDomain,
  );
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialUser.image);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);
  const [revokingAll, setRevokingAll] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const domainOptions = ENGINEERING_DOMAINS.map((d) => ({
    value: d.id,
    label: d.name[locale],
    description: d.defaultStacks.slice(0, 3).join(", "),
  }));

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, primaryDomain }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        errorCode?: string;
        data?: UserProfileDTO;
      } | null;
      if (!res.ok || !json?.success) {
        toast({
          title: getLocalizedErrorMessage(json?.errorCode, dict),
          variant: "error",
        });
        return;
      }
      patchUser({ name, primaryDomain });
      toast({ title: dict.settings.savedSuccess, variant: "success" });
    } catch {
      toast({ title: dict.errors.networkError, variant: "error" });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/user/avatar", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        errorCode?: string;
        data?: { image: string | null };
      } | null;
      if (!res.ok || !json?.success) {
        toast({
          title: getLocalizedErrorMessage(json?.errorCode, dict),
          variant: "error",
        });
        return;
      }
      const nextImg = json.data?.image ?? null;
      setAvatarUrl(nextImg);
      patchUser({ image: nextImg });
      toast({ title: dict.settings.avatarUpdated, variant: "success" });
    } catch {
      toast({ title: dict.errors.networkError, variant: "error" });
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleRemoveAvatar() {
    setUploadingAvatar(true);
    try {
      const res = await fetch("/api/user/avatar", { method: "DELETE" });
      if (!res.ok) {
        toast({ title: dict.errors.generic, variant: "error" });
        return;
      }
      setAvatarUrl(null);
      patchUser({ image: null });
      toast({ title: dict.settings.avatarRemoved, variant: "success" });
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleUpdatePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordError(null);

    const check = changePasswordSchema.safeParse({
      currentPassword: currentPassword || undefined,
      newPassword,
      confirmPassword,
    });
    if (!check.success) {
      setPasswordError(
        getLocalizedErrorMessage(resolveValidationErrorCode(check.error), dict),
      );
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/user/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: currentPassword || undefined,
          newPassword,
          confirmPassword,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        errorCode?: string;
      } | null;
      if (!res.ok || !json?.success) {
        setPasswordError(getLocalizedErrorMessage(json?.errorCode, dict));
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({ title: dict.settings.passwordUpdated, variant: "success" });
      setUser(null);
      router.push("/login");
      router.refresh();
    } catch {
      setPasswordError(dict.errors.networkError);
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/login");
    router.refresh();
  }

  async function handleLogoutAllDevices() {
    setRevokingAll(true);
    try {
      const res = await fetch("/api/auth/logout-all", { method: "POST" });
      if (!res.ok) {
        toast({ title: dict.errors.generic, variant: "error" });
        return;
      }
      setUser(null);
      toast({ title: dict.settings.logoutAllSuccess, variant: "success" });
      router.push("/login");
      router.refresh();
    } finally {
      setRevokingAll(false);
    }
  }

  async function handleDeleteAccount(e: FormEvent) {
    e.preventDefault();
    setDeleteError(null);
    setDeletingAccount(true);
    try {
      const res = await fetch("/api/user/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmText: deleteConfirmText,
          password: deletePassword || undefined,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        errorCode?: string;
      } | null;
      if (!res.ok || !json?.success) {
        setDeleteError(getLocalizedErrorMessage(json?.errorCode, dict));
        setDeletingAccount(false);
        return;
      }
      setUser(null);
      router.push("/");
      router.refresh();
    } catch {
      setDeleteError(dict.errors.networkError);
      setDeletingAccount(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
          {dict.settings.title}
        </h1>
        <p className="mt-1 text-sm text-muted">{dict.settings.subtitle}</p>
      </div>

      {/* Top Grid: Profile Info + Language & Appearance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Card 1: Profile Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserIcon className="h-4 w-4 text-brand" />
              {dict.settings.profileCard}
            </CardTitle>
            <CardDescription>{dict.settings.profileSub}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap items-center gap-4">
              <UserAvatar name={name} image={avatarUrl} size={64} />
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={uploadingAvatar}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Camera className="h-3.5 w-3.5" />
                    {dict.settings.uploadPhoto}
                  </Button>
                  {avatarUrl ? (
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={uploadingAvatar}
                      onClick={handleRemoveAvatar}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {dict.settings.removePhoto}
                    </Button>
                  ) : null}
                </div>
                <p className="text-[11px] text-muted">
                  {dict.settings.photoHint}
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="settings-name">{dict.settings.fullName}</Label>
                <Input
                  id="settings-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>{dict.settings.primaryDomain}</Label>
                <Select
                  value={primaryDomain}
                  onChange={setPrimaryDomain}
                  options={domainOptions}
                  ariaLabel={dict.settings.primaryDomain}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>{dict.settings.email}</Label>
                  <Badge variant={initialUser.emailVerified ? "emerald" : "warn"}>
                    {initialUser.emailVerified
                      ? dict.settings.verifiedBadge
                      : dict.settings.unverifiedBadge}
                  </Badge>
                </div>
                <Input value={initialUser.email} disabled dir="ltr" />
              </div>

              <Button type="submit" loading={savingProfile}>
                {savingProfile
                  ? dict.settings.saving
                  : dict.settings.saveProfile}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Card 2: Language & Theme Preferences */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-brand" />
              {dict.settings.preferencesCard}
            </CardTitle>
            <CardDescription>{dict.settings.preferencesSub}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2.5">
              <Label>{dict.settings.languageLabel}</Label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      id: "en" as const,
                      title: dict.settings.langEn,
                      sub: dict.settings.langEnSub,
                    },
                    {
                      id: "fa" as const,
                      title: dict.settings.langFa,
                      sub: dict.settings.langFaSub,
                    },
                  ] as const
                ).map((item) => {
                  const active = locale === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setLocale(item.id, true)}
                      className={cn(
                        "flex items-center justify-between rounded-xl border p-3.5 text-start transition-all cursor-pointer",
                        active
                          ? "border-brand bg-brand-soft/60"
                          : "border-border-subtle bg-canvas hover:border-border-strong",
                      )}
                    >
                      <div>
                        <p className="text-sm font-bold text-foreground">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-muted">{item.sub}</p>
                      </div>
                      {active ? (
                        <Check className="h-4 w-4 text-brand shrink-0" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <Label>{dict.settings.themeLabel}</Label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      id: "dark" as const,
                      title: dict.settings.themeDark,
                      sub: dict.settings.themeDarkSub,
                      Icon: Moon,
                    },
                    {
                      id: "light" as const,
                      title: dict.settings.themeLight,
                      sub: dict.settings.themeLightSub,
                      Icon: Sun,
                    },
                  ] as const
                ).map(({ id, title, sub, Icon }) => {
                  const active = theme === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTheme(id, true)}
                      className={cn(
                        "flex items-center justify-between rounded-xl border p-3.5 text-start transition-all cursor-pointer",
                        active
                          ? "border-brand bg-brand-soft/60"
                          : "border-border-subtle bg-canvas hover:border-border-strong",
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 text-brand shrink-0" />
                        <div>
                          <p className="text-sm font-bold text-foreground">
                            {title}
                          </p>
                          <p className="text-[11px] text-muted">{sub}</p>
                        </div>
                      </div>
                      {active ? (
                        <Check className="h-4 w-4 text-brand shrink-0" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Card 3: Security & Change Password */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-brand" />
            {dict.settings.securityCard}
          </CardTitle>
          <CardDescription>
            {initialUser.hasPassword
              ? dict.settings.securitySub
              : dict.settings.oauthOnlyHint}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {initialUser.hasPassword ? (
                <div className="space-y-1.5">
                  <Label htmlFor="cur-pass">
                    {dict.settings.currentPassword}
                  </Label>
                  <Input
                    id="cur-pass"
                    type="password"
                    dir="ltr"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••••••"
                  />
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="new-pass">{dict.settings.newPassword}</Label>
                <Input
                  id="new-pass"
                  type="password"
                  dir="ltr"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••••••"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="conf-pass">
                  {dict.settings.confirmPassword}
                </Label>
                <Input
                  id="conf-pass"
                  type="password"
                  dir="ltr"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                />
              </div>
            </div>

            <FieldError message={passwordError} />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted">{dict.auth.passwordRules}</p>
              <Button type="submit" loading={savingPassword}>
                {dict.settings.updatePassword}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Card 4: Sign Out & Logout All Devices */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              {dict.settings.signOutCard}
            </h3>
            <p className="text-xs text-muted">{dict.settings.signOutDesc}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              loading={revokingAll}
              onClick={handleLogoutAllDevices}
            >
              <ShieldAlert className="h-4 w-4 text-warn-text" />
              {dict.settings.logoutAllBtn}
            </Button>
            <Button variant="danger" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              {dict.settings.signOutBtn}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Card 5: GDPR Data Export & Permanent Account Deletion */}
      <Card className="border-danger-text/20">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              {dict.settings.privacyCard}
            </h3>
            <p className="text-xs text-muted">{dict.settings.privacyDesc}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a href="/api/user/export">
              <Button variant="outline">
                <Download className="h-4 w-4" />
                {dict.settings.exportDataBtn}
              </Button>
            </a>
            <Button
              variant="danger"
              onClick={() => {
                setDeleteError(null);
                setDeleteConfirmText("");
                setDeletePassword("");
                setDeleteDialogOpen(true);
              }}
            >
              <Trash2 className="h-4 w-4" />
              {dict.settings.deleteAccountBtn}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        title={dict.settings.deleteDialogTitle}
        description={dict.settings.deleteDialogDesc}
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          {initialUser.hasPassword ? (
            <div className="space-y-1.5">
              <Label htmlFor="del-pass">{dict.settings.currentPassword}</Label>
              <Input
                id="del-pass"
                type="password"
                dir="ltr"
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="••••••••••••"
              />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="del-confirm">
              {dict.settings.deleteConfirmLabel}
            </Label>
            <Input
              id="del-confirm"
              dir="ltr"
              required
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
            />
          </div>

          <FieldError message={deleteError} />

          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              {dict.common.cancel}
            </Button>
            <Button
              type="submit"
              variant="danger"
              loading={deletingAccount}
              disabled={deleteConfirmText !== "DELETE"}
            >
              {dict.settings.deleteAccountBtn}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
