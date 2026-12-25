import { useEffect, useRef, useState } from "react";
import { ViewerEngine } from "@aicad/bim-viewer";

export function useViewer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [engine, setEngine] = useState<ViewerEngine | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const viewerEngine = new ViewerEngine(containerRef.current);
    let isMounted = true;

    viewerEngine.initialize().then(() => {
      if (isMounted) {
        setEngine(viewerEngine);
      } else {
        viewerEngine.dispose();
      }
    });

    return () => {
      isMounted = false;
      viewerEngine.dispose();
    };
  }, []);

  return { containerRef, engine };
}
