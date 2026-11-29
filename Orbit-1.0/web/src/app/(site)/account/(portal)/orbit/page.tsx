import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { fmt, fmtDate } from "@/lib/i18n";
import Image from "next/image";
import { productImage } from "@/lib/catalog";
import { DeviceRegister, DeviceTokenButton } from "@/components/account/forms";

export default async function MyOrbit() {
  const user = await requireUser();
  const { t, locale } = await getT();
  const devices = await db.device.findMany({ where: { userId: user.id }, include: { serial: { include: { product: { include: { media: true } } } }, tokens: { where: { revokedAt: null } } }, orderBy: { registeredAt: "desc" } });
  return (
    <div>
      <h1 className="type-display text-display-md">{t.account.devicesTitle}</h1>
      <p className="mt-2 max-w-2xl text-muted">{t.account.devicesBody}</p>
      <div className="panel mt-8 p-6"><DeviceRegister /></div>
      {devices.length === 0 ? (
        <p className="mt-10 rounded-xl3 border border-dashed border-line p-10 text-center text-muted">{t.account.devicesEmpty}</p>
      ) : (
        <ul className="mt-10 grid gap-5 sm:grid-cols-2">
          {devices.map((d) => (
            <li key={d.id} className="panel overflow-hidden">
              <div className="stage-light relative aspect-[16/9]"><Image src={productImage(d.serial.product)} alt="" fill sizes="400px" className="object-contain p-4" /></div>
              <div className="p-5 text-sm">
                <p className="type-wide text-lg">{d.nickname || d.serial.product.name}</p>
                <p className="text-muted">{d.serial.product.name}</p>
                <dl className="mt-3 grid grid-cols-2 gap-2">
                  <dt className="text-muted">{t.account.serial}</dt><dd>{d.serial.serial}</dd>
                  <dt className="text-muted">{t.product.warranty}</dt><dd>{d.serial.warrantyUntil ? fmt(t.account.warrantyUntil, { date: fmtDate(d.serial.warrantyUntil, locale) }) : t.account.warrantyUnknown}</dd>
                  <dt className="text-muted">Firmware</dt><dd>{d.firmware ?? "—"}</dd>
                  <dt className="text-muted">{t.os.demo.online}</dt><dd>{d.lastSeenAt ? fmtDate(d.lastSeenAt, locale, true) : "—"}</dd>
                </dl>
                <p className="mt-4 text-xs text-muted">{t.account.deviceApiBody}</p>
                <DeviceTokenButton deviceId={d.id} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
