"use client";

import { createContext, useContext, type ReactNode } from "react";
import { packageSharePath } from "@/lib/package-total";
import type { PackageInput, PackageResult } from "@/types/package";
import {
  createPackageAction,
  deletePackageAction,
  setPackageLikeAction,
  updatePackageAction,
} from "../actions";

export type BoxActions = {
  create: (input: PackageInput) => Promise<PackageResult<{ id: string }>>;
  update: (id: string, input: PackageInput) => Promise<PackageResult<{ id: string }>>;
  remove: (id: string) => Promise<PackageResult<null>>;
  setLike: (id: string, liked: boolean) => Promise<PackageResult<{ liked: boolean; likeCount: number }>>;
};

export type BoxPaths = {
  list: string;
  create: string;
  detail: (id: string) => string;
  edit: (id: string) => string;
};

type Box = { actions: BoxActions; paths: BoxPaths };

const REAL: Box = {
  actions: {
    create: (input) => createPackageAction(input),
    update: (id, input) => updatePackageAction(id, input),
    remove: (id) => deletePackageAction(id),
    setLike: (id, liked) => setPackageLikeAction(id, liked),
  },
  paths: {
    list: "/packages",
    create: "/packages/new",
    detail: packageSharePath,
    edit: (id) => `/packages/${id}/edit`,
  },
};

const BoxContext = createContext<Box>(REAL);

export function BoxProvider({ value, children }: { value: Box; children: ReactNode }) {
  return <BoxContext.Provider value={value}>{children}</BoxContext.Provider>;
}

export function useBox() {
  return useContext(BoxContext);
}
