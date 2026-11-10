export default function Page() {
  return (
    <div>
      <h1 className="text-[32px] font-medium">Notdienst für Bestandskunden.</h1>
      <p className="mt-4 max-w-[40em] text-[20px] leading-[30px]">Wenn die Heizung ausfällt, erreichen Sie uns unter 04500 90 40 00. Bei Gasgeruch oder einer akuten Gefahr rufen Sie zuerst die 112.</p>
      <a href="tel:04500904000" className="mt-6 inline-flex h-11 items-center rounded-[4px] bg-[var(--w-notdienst)] px-5 text-white">Notdienst anrufen</a>
      <ul className="mt-8 list-disc space-y-2 pl-5 text-[18px] leading-7">
        <li>Mo–Do nach 17:00 bis 21:00 und Fr nach 16:00 bis 21:00: 50 % Zuschlag.</li>
        <li>21:00–07:30 an Werktagen: 100 %.</li>
        <li>Samstag 12:00–21:00: 50 %. Samstag 21:00 bis Montag 07:30 sowie jeder Sonntag und Feiertag: 100 %.</li>
        <li>Nur Bestandskunden im Einzugsgebiet. Keine Verkaufstermine am Sonntag 03:00.</li>
      </ul>
      <p className="mt-6 font-medium">Der Chat ist kein Ersatz für 112.</p>
    </div>
  );
}
