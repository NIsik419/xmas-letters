"use client";

import { COUNTRIES } from "@/lib/seoul/countries";
import { useI18n } from "@/i18n/client";

/** 나라 고르기(네이티브 select: 휴대폰에서 고르기 쉬움) */
export default function CountrySelect({ id, value, onChange, label }: { id: string; value: string; onChange: (code: string) => void; label: string }) {
  const { t, lang } = useI18n();
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{t.seoul.countryPick}</option>
        {COUNTRIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c[lang]}
          </option>
        ))}
      </select>
    </div>
  );
}
