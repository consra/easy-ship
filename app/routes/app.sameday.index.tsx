import { redirect } from "@remix-run/node";
import type { LoaderFunction } from "@remix-run/node";

export const loader: LoaderFunction = async () => {
  return redirect("/app/sameday/settings");
};

export default function SamedayIndex() {
  return null;
} 