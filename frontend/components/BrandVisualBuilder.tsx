"use client";

import { useState } from "react";
import { Building2, Image, Layers, LayoutTemplate } from "./Icons";
import type { BrandKitData } from "../lib/brandKitStorage";
import { BRAND_VISUAL_FORMATS, BrandVisualFormat, buildBrandVisualPrompt } from "../lib/brandVisuals";

const ICONS = { catalog: LayoutTemplate, billboard: Building2, billboard3d: Layers, lifestyle: Image };

export interface BrandVisualSelection {
  format: BrandVisualFormat;
  title: string;
  subject: string;
  prompt: string;
  style: string;
  presetId?: string;
  usePalette: boolean;
}

export function BrandVisualBuilder({ brandKit, onApply }: {
  brandKit: BrandKitData;
  onApply: (selection: BrandVisualSelection) => void;
}) {
  const [formatId, setFormatId] = useState<BrandVisualFormat>("catalog");
  const format = BRAND_VISUAL_FORMATS[formatId];
  const [layout, setLayout] = useState<string>(format.layouts[0].name);
  const [setting, setSetting] = useState<string>(format.settings[0]);
  const [customSetting, setCustomSetting] = useState("");
  const [subject, setSubject] = useState("");
  const [headline, setHeadline] = useState("");
  const [usePalette, setUsePalette] = useState(true);
  const [useSize, setUseSize] = useState(true);
  const [applied, setApplied] = useState(false);
  const hasSetting = formatId !== "billboard" || layout !== "Flat artwork";

  function selectFormat(next: BrandVisualFormat) {
    const choice = BRAND_VISUAL_FORMATS[next];
    setFormatId(next);
    setLayout(choice.layouts[0].name);
    setSetting(choice.settings[0]);
    setApplied(false);
  }

  function apply() {
    if (!subject.trim()) return;
    onApply({
      format: formatId,
      title: format.title,
      subject: subject.trim(),
      prompt: buildBrandVisualPrompt({
        format: formatId,
        subject,
        headline,
        layout,
        setting: setting === "Custom setting" ? customSetting : setting,
        brand: brandKit,
        usePalette,
      }),
      presetId: useSize ? format.presetId : undefined,
      style: format.style,
      usePalette,
    });
    setApplied(true);
  }

  return (
    <section className="studio-card brand-visual-builder" aria-labelledby="brand-visuals-heading" onChange={() => setApplied(false)}>
      <h3 id="brand-visuals-heading" className="card-title">Brand visual builder</h3>
      <div className="brand-format-grid" role="group" aria-label="Visual format">
        {(Object.keys(BRAND_VISUAL_FORMATS) as BrandVisualFormat[]).map((id) => {
          const option = BRAND_VISUAL_FORMATS[id];
          const Icon = ICONS[id];
          return (
            <button type="button" className="btn-outline-sm brand-format-option" key={id} aria-pressed={formatId === id} onClick={() => selectFormat(id)}>
              <Icon size={19} aria-hidden="true" />
              <strong>{option.title}</strong>
              <small>{option.description}</small>
            </button>
          );
        })}
      </div>
      <div className="brand-visual-fields">
        <label className="brand-visual-subject">
          Product or campaign
          <input className="form-input" value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={420} placeholder="e.g. A matte-black insulated travel mug" />
        </label>
        <label>
          Composition
          <select className="form-input" value={layout} onChange={(event) => setLayout(event.target.value)}>
            {format.layouts.map(({ name }) => <option key={name}>{name}</option>)}
          </select>
        </label>
        {hasSetting && (
          <label>
            {formatId === "billboard" || formatId === "billboard3d" ? "Lighting" : "Setting"}
            <select className="form-input" value={setting} onChange={(event) => setSetting(event.target.value)}>
              {format.settings.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
        )}
        {hasSetting && setting === "Custom setting" && (
          <label>
            Describe the setting
            <input className="form-input" value={customSetting} onChange={(event) => setCustomSetting(event.target.value)} maxLength={140} />
          </label>
        )}
        <label>
          Headline (optional)
          <input className="form-input" value={headline} onChange={(event) => setHeadline(event.target.value)} maxLength={80} placeholder="Leave blank for a text-free visual" />
        </label>
      </div>
      <div className="brand-visual-options">
        <label><input type="checkbox" checked={usePalette} onChange={(event) => setUsePalette(event.target.checked)} /> Use Brand Kit colors</label>
        <label><input type="checkbox" checked={useSize} onChange={(event) => setUseSize(event.target.checked)} /> Use suggested platform and size</label>
      </div>
      <div className="overview-actions">
        <button type="button" className="action-btn primary" onClick={apply} disabled={!subject.trim() || (hasSetting && setting === "Custom setting" && !customSetting.trim())}>
          Apply to prompt
        </button>
        {applied && <a className="btn-outline-sm" href="#studio-image-prompt">Edit generated prompt</a>}
      </div>
    </section>
  );
}
