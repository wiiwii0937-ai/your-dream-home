import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

type Authorization = {
  client?: { name?: string; client_name?: string };
  redirect_uri?: string;
  scope?: string;
  scopes?: string[];
  redirect_url?: string;
  redirect_to?: string;
};
type OAuthResult = { data: Authorization | null; error: { message: string } | null };
type OAuthApi = {
  getAuthorizationDetails: (id: string) => Promise<OAuthResult>;
  approveAuthorization: (id: string) => Promise<OAuthResult>;
  denyAuthorization: (id: string) => Promise<OAuthResult>;
};
const oauth = () => (supabase.auth as unknown as { oauth: OAuthApi }).oauth;
const errorMessage = (error: unknown) => error instanceof Error ? error.message : "連線失敗，請稍後再試。";

export default function OAuthConsent() {
  const [params] = useSearchParams();
  const authorizationId = params.get("authorization_id") ?? "";
  const [details, setDetails] = useState<Authorization | null>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setDetails(null);
    setError(null);
    setActionError(null);
    (async () => {
      try {
        if (!authorizationId) throw new Error("授權連結不完整，請從外部應用程式重新連結。");
        const { data: sess, error: sessionError } = await supabase.auth.getSession();
        if (!active) return;
        if (sessionError) throw sessionError;
        if (!sess.session) {
          const next = window.location.pathname + window.location.search + window.location.hash;
          window.location.href = "/auth?next=" + encodeURIComponent(next);
          return;
        }
        setEmail(sess.session.user.email ?? "已登入帳號");
        const { data, error: providerError } = await oauth().getAuthorizationDetails(authorizationId);
        if (!active) return;
        if (providerError) throw new Error(providerError.message);
        const immediate = data?.redirect_url ?? data?.redirect_to;
        if (immediate && !data?.client) {
          window.location.href = immediate;
          return;
        }
        if (!data?.client) throw new Error("授權請求已失效，請從外部應用程式重新連結。");
        setDetails(data);
      } catch (failure) {
        if (active) setError(errorMessage(failure));
      }
    })();
    return () => { active = false; };
  }, [authorizationId, attempt]);

  async function decide(approve: boolean) {
    if (busy || !details) return;
    setBusy(true);
    setActionError(null);
    try {
      const { data, error: providerError } = approve
        ? await oauth().approveAuthorization(authorizationId)
        : await oauth().denyAuthorization(authorizationId);
      if (providerError) throw new Error(providerError.message);
      const target = data?.redirect_url ?? data?.redirect_to;
      if (!target) throw new Error("未取得返回連結，請重試。");
      window.location.href = target;
    } catch (failure) {
      setActionError(`${approve ? "同意" : "取消"}連結失敗：${errorMessage(failure)}`);
    } finally {
      setBusy(false);
    }
  }

  async function switchAccount() {
    setBusy(true);
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      const next = window.location.pathname + window.location.search + window.location.hash;
      window.location.href = "/auth?next=" + encodeURIComponent(next);
    } catch (failure) {
      setActionError(errorMessage(failure));
      setBusy(false);
    }
  }

  const clientName = details?.client?.name ?? details?.client?.client_name ?? "外部應用程式";
  const scopes = details?.scopes ?? details?.scope?.split(/\s+/).filter(Boolean) ?? [];
  const scopeLabels: Record<string, string> = { openid: "確認您的身分", email: "分享您的電子信箱", profile: "分享您的基本個人資料" };

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        {error ? <>
          <CardHeader>
            <CardTitle>無法載入授權請求</CardTitle>
            <CardDescription role="alert">{error}</CardDescription>
          </CardHeader>
          <CardContent><Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>重試</Button></CardContent>
        </> : !details ? (
          <CardContent role="status" className="flex items-center gap-2 py-10 justify-center text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> 載入中…
          </CardContent>
        ) : <>
          <CardHeader>
            <CardTitle className="break-words">將「{clientName}」連結到築安心</CardTitle>
            <CardDescription>這讓 {clientName} 可以您的身分使用本網站。</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm break-all">{email}</p>
              <Button variant="link" size="sm" disabled={busy} onClick={switchAccount}>切換帳號</Button>
            </div>
            {details.redirect_uri && <p className="text-sm text-muted-foreground break-all">返回網址：{details.redirect_uri}</p>}
            {scopes.length > 0 && <ul className="list-disc pl-5 text-sm space-y-1">{scopes.map((scope) => <li key={scope}>{scopeLabels[scope] ?? `額外要求的權限：${scope}`}</li>)}</ul>}
            <p className="text-sm">可瀏覽作品；諮詢名單與流量統計僅供管理員讀取。</p>
            <p className="text-sm text-muted-foreground">此連結不會繞過本網站的帳號權限與資料保護規則。</p>
            {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
            <div className="flex gap-3">
              <Button disabled={busy} onClick={() => decide(true)} className="flex-1">
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}同意連結
              </Button>
              <Button disabled={busy} variant="outline" onClick={() => decide(false)} className="flex-1">取消連結</Button>
            </div>
          </CardContent>
        </>}
      </Card>
    </main>
  );
}
