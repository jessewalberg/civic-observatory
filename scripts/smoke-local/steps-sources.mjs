import assert from "node:assert/strict";
import { strToU8, zipSync } from "fflate";

export async function uploadsAndScrape(t) {
	const { request, rpc, row, drain, meeting, pass, bindings, sourceText } = t;
	const { municipalityId } = t.data;
	bindings.OUTBOUND_ENABLED = "true";
	await t.worker.setBindings({ OUTBOUND_ENABLED: "true" });
	const text = `Uploaded minutes. ${sourceText}`;
	const upload = await request("/api/documents", {
		method: "POST",
		headers: { "Content-Type": "text/plain" },
		body: text,
	});
	assert.equal(upload.status, 201);
	const { documentId } = await upload.json();
	const meetingId = await meeting(municipalityId, "Uploaded local minutes", {
		documentId,
	});
	const docxText = `${sourceText} Public comment & discussion recorded.`;
	const docx = zipSync({
		"[Content_Types].xml": strToU8(
			'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
		),
		"_rels/.rels": strToU8(
			'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
		),
		"word/document.xml": strToU8(
			`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${docxText.replaceAll("&", "&amp;")}</w:t></w:r></w:p></w:body></w:document>`,
		),
	});
	const docxUpload = await request("/api/documents", {
		method: "POST",
		headers: {
			"Content-Type":
				"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
		},
		body: docx,
	});
	assert.equal(docxUpload.status, 201);
	const docxId = await meeting(municipalityId, "Uploaded DOCX minutes", {
		documentId: (await docxUpload.json()).documentId,
	});
	const scrape = await rpc("functions/scrapeJobs/mutations:triggerScrape", {
		municipalityId,
	});
	assert.equal(scrape.success, true, scrape.error);
	assert.equal(scrape.stats.created, 1);
	await drain();
	assert.equal((await row(meetingId)).rawContent, text);
	assert.equal((await row(docxId)).rawContent.trim(), docxText);
	const meetings = await rpc("functions/meetings/queries:listByMunicipality", {
		municipalityId,
	});
	assert(
		meetings.meetings
			.find((item) => item.sourceType === "scraped")
			?.rawContent.includes("public park proposal"),
	);
	pass(
		"R2 TXT/DOCX uploads, public-source HTML scraping, PDF extraction and native cron/outbox processing; no AI provider requests",
	);
	t.data.meetingId = meetingId;
}

export async function sourceNetworkGuards(t) {
	const { row, drain, meeting, pass, network, source } = t;
	const { municipalityId } = t.data;
	for (const [label, url] of [
		["loopback", "http://127.0.0.1/metadata"],
		["numeric loopback", "http://2130706433/metadata"],
		["IPv6 loopback", "http://[::1]/metadata"],
		["mapped IPv6", "http://[::ffff:127.0.0.1]/metadata"],
		["private redirect", `${source}/redirect-internal`],
		["private DNS redirect", `${source}/redirect-private-dns`],
	]) {
		const id = await meeting(municipalityId, label, { sourceUrl: url });
		await drain();
		assert.match((await row(id)).processingError, /not public|non-public/);
	}
	assert(
		!network.some(
			(item) =>
				item.host === "127.0.0.1" || item.host === "private.example.org",
		),
	);
	const redirected = await meeting(municipalityId, "Safe public redirect", {
		sourceUrl: `${source}/redirect-public`,
	});
	await drain();
	assert((await row(redirected)).rawContent.includes("public park proposal"));
	pass(
		"signed-in sourceUrl cannot reach internal IPv4/IPv6, numeric aliases or private redirect/DNS targets; a public redirect still extracts its PDF",
	);
}
