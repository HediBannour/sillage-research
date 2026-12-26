import { Suspense } from "react";
import { Route, Router, Switch } from "wouter";
import type { Family, Kind } from "~/lib/catalog";
import { BASE } from "~/lib/lang";
import { aroundNav } from "~/lib/route";
import { CategoryPage, DemoPage, DemosPage, EnginePage, EnginesPage, FoundationPage, FullPage, FullSite, FuturePage, FuturesPage, GuidePage, HomePage, Isolated, IsolatedKit, IsolatedRecipe, KitPage, KitsPage, LegalPage, McpPage, PiecePage, SelectionPage, ShareCard, SitePage, SitesPage, SkillPage, SkillsPage } from "~/pages";
import { NotFound } from "~/pages/not-found";
import { Shell } from "~/ui/shell";
import { Safe, Waiting } from "~/ui/waiting";

const SHELF = /^\/(?<family>sections|cta|effects|transitions|agent-ui|charts|interactions)\/?$/;
const PIECE = /^\/(?<section>sections|cta|effects|transitions|agent-ui|charts|interactions)\/(?<name>[^/]+)\/?$/;

/** `path` : la page à écrire d'avance. Dans un navigateur, c'est l'adresse qui décide. */
export function App({ path }: { path?: string }) {
  return (
    <Router base={BASE} aroundNav={aroundNav} ssrPath={path && BASE + path}>
      <Suspense>
        <Switch>
          <Route path="/preview/recipes/:engine/:id">{(p) => <IsolatedRecipe engine={p.engine} id={p.id} />}</Route>
          <Route path="/preview/card/:name">{(p) => <ShareCard name={p.name} />}</Route>
          <Route path="/preview/kits/:name">{(p) => <IsolatedKit name={p.name} />}</Route>
          <Route path="/preview/pages/:name">{(p) => <FullPage key={p.name} name={p.name} />}</Route>
          <Route path="/preview/saas/:name">{(p) => <FullSite key={p.name} name={p.name} />}</Route>
          <Route path="/preview/:kind/:name">{(p) => <Isolated kind={p.kind as Kind} name={p.name} />}</Route>
          <Route path="*">
            {(at) => (
              <Shell>
                <Safe resetKey={at["*"]}>
                  <Suspense fallback={<Waiting />}>
                    <Switch>
                      <Route path="/" component={HomePage} />
                      <Route path={SHELF}>{(p) => <CategoryPage key={p.family} family={p.family as Family} />}</Route>
                      <Route path={PIECE}>{(p) => <PiecePage section={p.section ?? ""} name={p.name ?? ""} />}</Route>
                      <Route path="/saas" component={SitesPage} />
                      <Route path="/saas/:name">{(p) => <SitePage name={p.name} />}</Route>
                      <Route path="/pages" component={FuturesPage} />
                      <Route path="/pages/:name">{(p) => <FuturePage name={p.name} />}</Route>
                      <Route path="/demos" component={DemosPage} />
                      <Route path="/demos/:name">{(p) => <DemoPage name={p.name} />}</Route>
                      <Route path="/engines" component={EnginesPage} />
                      <Route path="/engines/:name">{(p) => <EnginePage name={p.name} />}</Route>
                      <Route path="/kits" component={KitsPage} />
                      <Route path="/kits/:name">{(p) => <KitPage name={p.name} />}</Route>
                      <Route path="/skills" component={SkillsPage} />
                      <Route path="/skills/:name">{(p) => <SkillPage name={p.name} />}</Route>
                      <Route path="/guides/installer">{() => <GuidePage name="installer" />}</Route>
                      <Route path="/guides/blender">{() => <GuidePage name="blender" />}</Route>
                      <Route path="/open-ui">{() => <GuidePage name="open-ui" />}</Route>
                      <Route path="/principles" component={FoundationPage} />
                      <Route path="/selection" component={SelectionPage} />
                      <Route path="/legal" component={LegalPage} />
                      <Route path="/mcp" component={McpPage} />
                      <Route>
                        <NotFound />
                      </Route>
                    </Switch>
                  </Suspense>
                </Safe>
              </Shell>
            )}
          </Route>
        </Switch>
      </Suspense>
    </Router>
  );
}
