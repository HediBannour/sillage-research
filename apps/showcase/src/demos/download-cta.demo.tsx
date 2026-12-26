import { DownloadCta, type DownloadBuild } from "@/cta/download-cta";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
const BUILDS: [DownloadBuild, ...DownloadBuild[]] = [
  { id: "mac", name: "macOS", detail: "macOS 14 ou plus, 84 Mo", href: "/telechargements/carnet.dmg" },
  { id: "windows", name: "Windows", detail: "Windows 11, 91 Mo", href: "/telechargements/carnet.exe" },
  { id: "linux", name: "Linux", detail: "AppImage, 88 Mo", href: "/telechargements/carnet.AppImage" },
];
// #endregion

export default defineDemo({
  controls: { platform: { kind: "select", label: "Système reconnu", options: ["auto", "mac", "windows", "linux"], value: "auto" } },
  act: async (hand) => {
    await hand.wait(500);
    await hand.press(["fieldset button", 1]);
    await hand.wait(1000);
    await hand.press(["fieldset button", 2]);
    await hand.wait(1000);
    await hand.press(["fieldset button", 0]);
    await hand.wait(800);
    await hand.press("a[download]", [0.4, 0.5]);
    await hand.wait(2200);
  },
  render: ({ platform }, mini) => (
    // Dans cette démonstration, aucun fichier ne part : le lien est retenu.
    <div onClickCapture={(event) => event.target instanceof Element && event.target.closest("a") && event.preventDefault()} className="w-96 max-w-full">
      <DownloadCta key={platform} builds={BUILDS} platform={mini ? "mac" : platform === "auto" ? undefined : platform} className="max-w-none" />
    </div>
  ),
  usage: ({ platform }) => ({ jsx: tag("DownloadCta", ["builds={BUILDS}", platform === "auto" ? "" : `platform="${platform}"`]) }),
});
