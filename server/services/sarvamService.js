/**
 * Sarvam AI Document Intelligence Parse Service
 * Official Document AI Parse API (Job -> Status -> Result workflow)
 * Docs: https://docs.sarvam.ai/api/api-guides-tutorials/document-intelligence/how-to/parse
 */

const SARVAM_BASE_URL = 'https://api.sarvam.ai/doc-ai/v1';

/**
 * Helper to resolve the Sarvam API key
 */
function resolveApiKey(customKey) {
  const key = customKey || process.env.SARVAM_API_KEY;
  if (!key || key === 'your_sarvam_api_key_here' || key.trim() === '') {
    throw new Error(
      'Sarvam API key is not configured. Please set SARVAM_API_KEY in server/.env or pass x-sarvam-api-key header.'
    );
  }
  return key.trim();
}

/**
 * Step 1: Create and start a Document Parse job
 * POST https://api.sarvam.ai/doc-ai/v1/job/parse
 *
 * @param {Object} options
 * @param {Buffer} options.fileBuffer - Binary buffer of the PDF
 * @param {string} [options.filename='document.pdf'] - Original file name
 * @param {string} [options.language='en-IN'] - Language code (e.g. 'en-IN' for English, 'hi-IN' for Hindi)
 * @param {string} [options.contentType='handwritten'] - 'handwritten', 'printed', or 'mixed'
 * @param {string} [options.outputFormat='json'] - 'json', 'md', or 'html'
 * @param {string} [options.apiKey] - Optional custom API key
 * @returns {Promise<{ jobId: string, status: string }>}
 */
async function startParseJob({
  fileBuffer,
  filename = 'document.pdf',
  language = 'en-IN',
  contentType = 'handwritten',
  outputFormat = 'json',
  apiKey,
}) {
  const key = resolveApiKey(apiKey);

  if (!fileBuffer || fileBuffer.length === 0) {
    throw new Error('No document file buffer provided for Sarvam parsing.');
  }

  const formData = new FormData();
  const blob = new Blob([fileBuffer], { type: 'application/pdf' });
  formData.append('file', blob, filename);
  formData.append('language', language);
  formData.append('output_format', outputFormat);
  formData.append('content_type', contentType);
  formData.append('model', 'sarvam-vision-v1');

  console.log(`🚀 [Sarvam Doc-AI] Submitting parse job for "${filename}" (Lang: ${language}, Content: ${contentType})...`);

  const response = await fetch(`${SARVAM_BASE_URL}/job/parse`, {
    method: 'POST',
    headers: {
      'api-subscription-key': key,
    },
    body: formData,
  });

  const responseData = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMsg =
      responseData?.message ||
      responseData?.detail ||
      responseData?.error ||
      `HTTP error ${response.status} ${response.statusText}`;
    console.error('❌ [Sarvam Doc-AI] Failed to start parse job:', errorMsg);
    throw new Error(`Sarvam Document AI Parse Error (${response.status}): ${errorMsg}`);
  }

  const jobId = responseData?.job_id;
  const status = responseData?.status || 'pending';

  if (!jobId) {
    throw new Error('Sarvam API did not return a job_id.');
  }

  console.log(`✅ [Sarvam Doc-AI] Job submitted successfully. Job ID: ${jobId} (Initial Status: ${status})`);
  return { jobId, status };
}

/**
 * Step 2: Poll Parse Job Status
 * GET https://api.sarvam.ai/doc-ai/v1/job/{job_id}/status
 *
 * @param {string} jobId
 * @param {string} [apiKey]
 * @returns {Promise<{ jobId: string, status: string, pipeline: string, usage: Object, isTerminal: boolean, success: boolean }>}
 */
async function getJobStatus(jobId, apiKey) {
  const key = resolveApiKey(apiKey);

  if (!jobId) {
    throw new Error('jobId is required to check job status.');
  }

  const response = await fetch(`${SARVAM_BASE_URL}/job/${jobId}/status`, {
    method: 'GET',
    headers: {
      'api-subscription-key': key,
    },
  });

  const responseData = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMsg =
      responseData?.message ||
      responseData?.detail ||
      `HTTP error ${response.status} ${response.statusText}`;
    throw new Error(`Sarvam Job Status Error (${response.status}): ${errorMsg}`);
  }

  const status = responseData?.status || 'unknown';
  const terminalStatuses = ['completed', 'partially_completed', 'failed', 'rejected'];
  const isTerminal = terminalStatuses.includes(status);
  const success = status === 'completed' || status === 'partially_completed';

  return {
    jobId: responseData.job_id || jobId,
    status,
    pipeline: responseData.pipeline || 'parse',
    usage: responseData.usage || null,
    createdAt: responseData.created_at,
    updatedAt: responseData.updated_at,
    isTerminal,
    success,
  };
}

/**
 * Step 3: Fetch Parse Job Results
 * GET https://api.sarvam.ai/doc-ai/v1/job/{job_id}/results
 *
 * Formats and structures the output into ordered, page-wise transcribed blocks.
 *
 * @param {string} jobId
 * @param {string} [apiKey]
 * @returns {Promise<Object>}
 */
async function getJobResults(jobId, apiKey) {
  const key = resolveApiKey(apiKey);

  if (!jobId) {
    throw new Error('jobId is required to fetch job results.');
  }

  const response = await fetch(`${SARVAM_BASE_URL}/job/${jobId}/results`, {
    method: 'GET',
    headers: {
      'api-subscription-key': key,
    },
  });

  if (response.status === 409) {
    throw new Error('Sarvam Parse Job is still running. Results are not ready yet.');
  }

  const responseData = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMsg =
      responseData?.message ||
      responseData?.detail ||
      `HTTP error ${response.status} ${response.statusText}`;
    throw new Error(`Sarvam Job Results Error (${response.status}): ${errorMsg}`);
  }

  // Parse and order documents and pages
  const rawDocuments = responseData.documents || [];
  const primaryDoc = rawDocuments[0] || {};
  const rawPages = primaryDoc.pages || [];

  // Sort pages strictly by page_num (1, 2, 3...)
  const sortedPages = [...rawPages].sort((a, b) => (Number(a.page_num) || 0) - (Number(b.page_num) || 0));

  const formattedPages = sortedPages.map((p, idx) => {
    const pageNum = Number(p.page_num) || idx + 1;
    // Sort text blocks strictly by reading_order
    const blocks = [...(p.blocks || [])].sort((a, b) => (Number(a.reading_order) || 0) - (Number(b.reading_order) || 0));

    // Combine all text blocks for this page
    const pageText = blocks
      .map((b) => b.text || '')
      .filter(Boolean)
      .join('\n\n');

    return {
      pageNumber: pageNum,
      status: p.status || 'completed',
      imageWidth: p.image_width || null,
      imageHeight: p.image_height || null,
      pageText: pageText.trim(),
      blockCount: blocks.length,
      blocks: blocks.map((b) => ({
        blockId: b.block_id,
        text: b.text || '',
        layoutTag: b.layout_tag || 'paragraph',
        readingOrder: b.reading_order,
        bboxNorm: b.bbox_norm || null,
      })),
    };
  });

  const fullText = formattedPages
    .map((p) => `--- Page ${p.pageNumber} ---\n\n${p.pageText}`)
    .join('\n\n====================\n\n');

  return {
    jobId: responseData.job_id || jobId,
    status: responseData.status || 'completed',
    type: responseData.type || 'digitise',
    usage: responseData.usage || null,
    filename: primaryDoc.filename || 'document.pdf',
    language: primaryDoc.language || 'en-IN',
    pageCount: formattedPages.length,
    pages: formattedPages,
    fullText,
    rawMetadata: {
      usage: responseData.usage,
      created_at: responseData.created_at,
    },
  };
}

/**
 * End-to-End Orchestrator:
 * Submits job, polls until completion, and returns page-wise extracted text.
 *
 * @param {Object} options
 * @param {Buffer} options.fileBuffer
 * @param {string} [options.filename='document.pdf']
 * @param {string} [options.language='en-IN']
 * @param {string} [options.contentType='handwritten']
 * @param {string} [options.apiKey]
 * @param {number} [options.pollIntervalMs=2500]
 * @param {number} [options.maxWaitMs=240000] (4 minutes max for large multi-page answer booklets)
 * @param {Function} [options.onProgress]
 * @returns {Promise<Object>}
 */
async function parseDocumentWaitUntilComplete({
  fileBuffer,
  filename = 'document.pdf',
  language = 'en-IN',
  contentType = 'handwritten',
  apiKey,
  pollIntervalMs = 2500,
  maxWaitMs = 240000,
  onProgress,
}) {
  const { jobId } = await startParseJob({
    fileBuffer,
    filename,
    language,
    contentType,
    outputFormat: 'json',
    apiKey,
  });

  const startTime = Date.now();
  let attempts = 0;

  while (Date.now() - startTime < maxWaitMs) {
    attempts++;
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));

    const statusObj = await getJobStatus(jobId, apiKey);
    const elapsedSeconds = Math.round((Date.now() - startTime) / 1000);

    if (onProgress) {
      onProgress({
        jobId,
        status: statusObj.status,
        usage: statusObj.usage,
        elapsedSeconds,
        attempt: attempts,
      });
    }

    console.log(
      `⏳ [Sarvam Doc-AI] Polling Job ${jobId} (${elapsedSeconds}s elapsed): Status is "${statusObj.status}"`
    );

    if (statusObj.isTerminal) {
      if (statusObj.success) {
        console.log(`🎉 [Sarvam Doc-AI] Job ${jobId} completed! Fetching structured page-wise results...`);
        const results = await getJobResults(jobId, apiKey);
        return {
          ...results,
          elapsedSeconds,
          attempts,
        };
      } else {
        throw new Error(
          `Sarvam Parse Job ended with terminal failure status: "${statusObj.status}". Usage: ${JSON.stringify(
            statusObj.usage
          )}`
        );
      }
    }
  }

  throw new Error(
    `Sarvam Parse Job timed out after ${Math.round(maxWaitMs / 1000)} seconds. Job ID: ${jobId}. You can still query this job later using its Job ID.`
  );
}

module.exports = {
  startParseJob,
  getJobStatus,
  getJobResults,
  parseDocumentWaitUntilComplete,
  resolveApiKey,
};
