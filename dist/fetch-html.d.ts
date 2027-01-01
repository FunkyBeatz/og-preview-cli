export interface FetchHtmlResult {
    html: string;
    finalUrl: string;
    status: number;
}
export declare function fetchHtml(url: string, timeoutMs: number): Promise<FetchHtmlResult>;
//# sourceMappingURL=fetch-html.d.ts.map