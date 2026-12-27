import { createContext, useContext, type PropsWithChildren } from "react";

import { LoadError, Loading } from "./components/loading";
import type { Crop } from "./crops";
import { useCropsQuery } from "./hooks";

const CropsContext = createContext<Crop[] | null>(null);

/** Shows its children once the plants are there. */
export function CropsProvider(props: PropsWithChildren) {
  const { data: crops, isError, refetch } = useCropsQuery();

  if (isError) return <LoadError onRetry={refetch} />;
  if (!crops) return <Loading />;
  return (
    <CropsContext.Provider value={crops}>
      {props.children}
    </CropsContext.Provider>
  );
}

// eslint-disable-next-line
export const useCrops = () => {
  const crops = useContext(CropsContext);
  if (crops === null) {
    throw new Error("useCrops must be used within a CropsProvider");
  }
  return crops;
};
