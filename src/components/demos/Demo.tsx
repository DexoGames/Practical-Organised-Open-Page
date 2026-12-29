import { Component, lazy, Suspense, type ComponentType, type ReactNode } from "react";
import type { DemoId } from "../../types/content";

// Each demo is its own download, fetched when its project is nearly on screen.
const DEMOS: Record<DemoId, ComponentType> = {
  "sr-code": lazy(() => import("./SrCodeDemo")),
  marsupial: lazy(() => import("./MarsupialDemo")),
  lyrik: lazy(() => import("./LyrikDemo").then((demo) => demo.loadLyrikDemo())),
  apexle: lazy(() => import("./ApexleDemo")),
  versus: lazy(() => import("./VersusDemo")),
  "pub-team": lazy(() => import("./PubTeamDemo")),
  foriom: lazy(() => import("./ForiomDemo")),
  "shot-in-the-dark": lazy(() => import("./ShotInTheDarkDemo")),
  "chess-2": lazy(() => import("./Chess2Demo")),
};

interface DemoProps {
  id: DemoId;
  /** The cover art, shown while the demo loads and if it can't. */
  fallback: ReactNode;
}

class ShowCoverOnError extends Component<{ cover: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.cover : this.props.children;
  }
}

/** A small working piece of a project, styled like the real thing. */
export function Demo({ id, fallback }: DemoProps) {
  const Piece = DEMOS[id];
  return (
    <ShowCoverOnError cover={fallback}>
      <Suspense fallback={fallback}>
        <Piece />
      </Suspense>
    </ShowCoverOnError>
  );
}
