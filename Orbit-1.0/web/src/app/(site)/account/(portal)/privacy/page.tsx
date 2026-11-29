import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { DeleteRequest } from "@/components/account/forms";

export default async function Privacy() {
  const u = await requireUser();
  const { t } = await getT();
  const pending = await db.deletionRequest.findFirst({ where: { userId: u.id, status: "PENDING" } });
  return (
    <div className="space-y-14">
      <h1 className="type-display text-display-md">{t.account.menu.privacy}</h1>
      <section>
        <h2 className="type-wide text-xl">{t.account.exportData}</h2>
        <p className="mt-2 max-w-xl text-muted">{t.account.exportBody}</p>
        <a href="/api/account/export" className="btn-secondary mt-4">{t.account.exportData}</a>
      </section>
      <section>
        <h2 className="type-wide text-xl">{t.account.deleteAccount}</h2>
        <p className="mt-2 max-w-xl text-muted">{t.account.deleteBody}</p>
        <div className="mt-4">{pending ? <p className="rounded-2xl border border-amber-500/40 p-4 text-sm">{t.account.deleteRequested}</p> : <DeleteRequest />}</div>
      </section>
    </div>
  );
}
