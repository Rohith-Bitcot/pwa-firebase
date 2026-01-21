import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

function getFiles(
  dir: string,
  fileList: string[] = [],
  rootDir: string = "",
  prefix: string = ""
) {
  if (!fs.existsSync(dir)) return fileList;

  const files = fs.readdirSync(dir);

  files.forEach((file) => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      getFiles(filePath, fileList, rootDir, prefix);
    } else {
      if (/\.(js|css|png|jpg|jpeg|svg|webp|ico|woff|woff2|json)$/.test(file)) {
        const relativePath = filePath
          .replace(rootDir, "")
          .split(path.sep)
          .join("/");
        fileList.push(`${prefix}${relativePath}`);
      }
    }
  });

  return fileList;
}

export async function GET() {
  try {
    const fileList: string[] = [];

    const nextStaticDir = path.join(process.cwd(), ".next", "static");
    getFiles(nextStaticDir, fileList, nextStaticDir, "/_next/static");

    const publicDir = path.join(process.cwd(), "public");
    getFiles(publicDir, fileList, publicDir, "");

    const cleanFiles = fileList.filter(
      (f) =>
        !f.endsWith(".map") &&
        !f.includes("/development/") &&
        !f.includes("/sw/") &&
        !f.endsWith("sw.js") &&
        !f.endsWith("mockServiceWorker.js")
    );

    const criticalRoutes = [
      "/",
      "/offline",
      "/chats",
      "/health-information",
      "/manifest.json",
    ];

    const finalList = [...new Set([...criticalRoutes, ...cleanFiles])];

    return NextResponse.json({ files: finalList });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
