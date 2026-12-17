import { NextResponse } from "next/server";
import {
  getTaxonomyCatalog,
  searchTaxonomyCatalog,
} from "@/config/taxonomy";
import { isDomainId } from "@/config/domains";
import { createRequestId } from "@/lib/utils/api-response";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = createRequestId();
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  const domainParam = searchParams.get("domain")?.trim() ?? "";

  if (query.length > 0) {
    const matches = searchTaxonomyCatalog(query).slice(0, 60);
    return NextResponse.json(
      {
        success: true,
        data: {
          query,
          results: matches.map(({ skill, primaryDomain }) => ({
            skill,
            primaryDomain: {
              id: primaryDomain.id,
              code: primaryDomain.code,
              name: primaryDomain.name,
              shortName: primaryDomain.shortName,
            },
          })),
        },
        requestId,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
        },
      },
    );
  }

  const catalog = getTaxonomyCatalog();

  if (domainParam) {
    if (!isDomainId(domainParam)) {
      return NextResponse.json(
        {
          success: false,
          errorCode: "NOT_FOUND",
          message: "Domain not found in taxonomy.",
          requestId,
        },
        { status: 404 },
      );
    }
    const domain = catalog.domains.find((d) => d.id === domainParam);
    return NextResponse.json(
      {
        success: true,
        data: { domain },
        requestId,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, max-age=600, stale-while-revalidate=3600",
        },
      },
    );
  }

  return NextResponse.json(
    {
      success: true,
      data: catalog,
      requestId,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=600, stale-while-revalidate=3600",
      },
    },
  );
}
