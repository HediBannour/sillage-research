import { useRef, useState } from "react";
import { ColorPicker } from "@/components/sillage/interactions/color-picker";
import { ImageCropper } from "@/components/sillage/interactions/image-cropper";
import { InlineEdit } from "@/components/sillage/interactions/inline-edit";
import { ModalDialog } from "@/components/sillage/interactions/modal-dialog";
import type { PageProps } from "./desk";
import { firstName } from "./people";
import { Button, Heading, Problem, ReadOnly, Setting, useAct } from "./ui";

const checkAddress = (text: string) => (/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(text) ? null : "At least three characters: unaccented letters, digits, hyphens.");

/** Black or white: whichever reads best on this color. */
export function inkOn(color: string): "black" | "white" {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((at) => (parseInt(color.slice(at, at + 2), 16) / 255) ** 2.2);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 0.18 ? "black" : "white";
}

/** The image of the workspace, or the first letter of its name. */
export function Logo({ name, src, className = "" }: { name: string; src?: string; className?: string }) {
  return src ? <img src={src} alt="" className={`shrink-0 rounded-(--sr-radius-control) object-cover ${className}`} /> : <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-(--sr-radius-control) bg-(--sr-lift) font-medium ${className}`}>{name.slice(0, 1).toUpperCase()}</span>;
}

/** Everything here is a setting: the pencil is visible without having to look for it. */
const PENCIL = "[&_svg]:opacity-100";

/** How the workspace presents itself: its name, its address, its image, its color. */
export function SpacePage({ space, desk, keep, me, may }: PageProps) {
  const free = may("shape");
  const [color, setColor] = useState(space.color);
  const [picture, setPicture] = useState<File | null>(null);
  const files = useRef<HTMLInputElement>(null);
  const paint = useAct("space/color");
  return (
    <>
      <Heading title="General">The name, image and color seen by the people you invite.</Heading>
      {!free && <ReadOnly space={space} right="shape" />}
      <Setting id="space/name" title="Workspace name">
        <div className="text-(length:--sr-text-lg)/[1.4]">{free ? <InlineEdit label="Workspace name" value={space.name} className={PENCIL} onSave={(name) => keep(desk.save({ name }), (s) => ({ ...s, name }))} /> : <bdi>{space.name}</bdi>}</div>
      </Setting>
      <Setting id="space/address" title="Workspace address" help="The old address keeps working for ninety days.">
        <div dir="ltr" className="flex flex-wrap items-baseline font-(family-name:--sr-font-code) text-(length:--sr-text-sm)/[1.45] pointer-coarse:text-(length:--sr-text-base)/[1.55]">
          <span className="text-(--sr-ink-2)">{space.domain}/</span>
          {free ? <InlineEdit label="Workspace address" value={space.address} check={checkAddress} className={PENCIL} onSave={(address) => keep(desk.save({ address }), (s) => ({ ...s, address }))} /> : space.address}
        </div>
      </Setting>
      <Setting id="space/logo" title="Logo" help="A square. It is shown small: a simple mark reads better than a name.">
        <div className="flex items-center gap-4">
          <Logo name={space.name} src={space.logo} className="size-14 text-(length:--sr-text-xl)/[1.2]" />
          <Logo name={space.name} src={space.logo} className="size-6 text-(length:--sr-text-xs)/[1.4]" />
          {free && (
            <>
              <input ref={files} type="file" accept="image/*" tabIndex={-1} aria-label="Logo file" className="sr-only" onChange={(e) => { setPicture(e.target.files?.[0] ?? null); e.target.value = ""; }} />
              <Button onClick={() => files.current?.click()}>{space.logo ? "Change" : "Choose an image"}</Button>
            </>
          )}
        </div>
        <ModalDialog open={picture !== null} light={false} onOpenChange={() => setPicture(null)} title="Frame the logo" className="max-h-[calc(100%-2rem)]">
          {picture && (
            <ImageCropper
              src={picture}
              label="Logo"
              size={256}
              seen={[56, 24]}
              className="max-w-none"
              onCancel={() => setPicture(null)}
              onDone={(image) => keep(desk.saveLogo(image), (s, logo) => ({ ...s, logo })).then(() => setPicture(null))}
            />
          )}
        </ModalDialog>
      </Setting>
      <Setting id="space/color" title="Color" help="The color of buttons and links, in the app and in emails.">
        {free ? (
          <ColorPicker label="Workspace color" value={color} onChange={setColor} against={[{ label: "a white email", color: "#fff" }]} />
        ) : (
          <p dir="ltr" className="flex items-center gap-3 font-(family-name:--sr-font-code) text-(length:--sr-text-sm)/[1.45]"><span className="size-8 rounded-(--sr-radius-control)" style={{ background: space.color }} />{space.color}</p>
        )}
        {color !== space.color && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button look="main" aria-busy={paint.busy} onClick={() => void paint.act(() => keep(desk.save({ color }), (s) => ({ ...s, color })))}>{paint.busy ? "One moment…" : "Keep this color"}</Button>
            <Button look="quiet" onClick={() => setColor(space.color)}>Go back to the old one</Button>
          </div>
        )}
        <Problem>{paint.problem}</Problem>
      </Setting>
      <figure className="mt-10">
        <figcaption className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">The email an invited person receives</figcaption>
        <div data-mode="light" className="mt-3 max-w-md rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-paper) p-6 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink)">
          <Logo name={space.name} src={space.logo} className="size-10" />
          <p className="mt-5 text-(length:--sr-text-lg)/[1.4] font-medium text-balance">{firstName(me.name)} invites you to <bdi>{space.name}</bdi></p>
          <p className="mt-2 text-(--sr-ink-2)">The link works for seven days. You have nothing to pay.</p>
          <p className="mt-5"><span className="inline-block rounded-(--sr-radius-control) px-4 py-2.5 font-medium" style={{ background: color, color: inkOn(color) }}>Join</span></p>
          <p dir="ltr" className="mt-5 text-(length:--sr-text-xs)/[1.4] wrap-anywhere text-(--sr-ink-3)">{space.domain}/{space.address}</p>
        </div>
      </figure>
    </>
  );
}
