process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const sharp = require("sharp");

const { Agent, fetch } = require("undici");
const dns = require("dns/promises");

const customLookup = async (hostname, options, callback) => {
  try {
    if (hostname === process.env.OVERRIDE_HOST_NAME) {
      //console.log("Custom DNS Lookup override for:", hostname);
      callback(null, [
        {
          address: process.env.OVERRIDE_HOST_IP,
          family: 4,
        },
      ]);
    } else {
      //console.log("Custom DNS Lookup default for:", hostname);
      callback(null, await dns.lookup(hostname, options));
    }
  } catch (err) {
    //console.log("Custom DNS Lookup Error:", err);
    callback(null, await dns.lookup(hostname, options));
  }
};

const agent = new Agent({
  connect: {
    lookup: customLookup,
  },
});

/**
 * Your HTTP handling function, invoked with each request. This is an example
 * function that echoes its input to the caller, and returns an error if
 * the incoming request is something other than an HTTP POST or GET.
 *
 * In can be invoked with 'func invoke'
 * It can be tested with 'npm test'
 *
 * @param {Context} context a context object.
 * @param {object} context.body the request body if any
 * @param {object} context.query the query string deserialized as an object, if any
 * @param {object} context.log logging object with methods for 'info', 'warn', 'error', etc.
 * @param {object} context.headers the HTTP request headers
 * @param {string} context.method the HTTP request method
 * @param {string} context.httpVersion the HTTP protocol version
 * See: https://github.com/knative/func/blob/main/docs/function-developers/nodejs.md#the-context-object
 */
const handle = async (context, body) => {
  //console.log("query", context.query); // context.query.id
  //console.log("body", body);

  try {
    if (context.method !== "POST") {
      throw new Error("POST method expected.");
    }

    const img = await fetch(body.readUrl, { dispatcher: agent });
    const inputBuffer = Buffer.from(await img.arrayBuffer());

    const sharpInstance = sharp(inputBuffer);
    const metadata = await sharpInstance.metadata();
    // console.log("Image metadata:", metadata.width, metadata.height, metadata.format);

    const resizeOpts = {};
    const resizeOptsThumb = {};
    if (metadata.width > metadata.height) {
      resizeOpts.width = 800;
      resizeOptsThumb.width = 200;
    } else {
      resizeOpts.height = 800;
      resizeOptsThumb.height = 200;
    }

    const resizedImage = await sharpInstance
      .resize(resizeOpts)
      .toFormat("jpeg")
      .toBuffer();

    const thumbnailImage = await sharpInstance
      .resize(resizeOptsThumb)
      .toFormat("jpeg")
      .toBuffer();

    const h = new Headers();
    h.append("Content-Type", "image/jpeg");

    const requestOptions = {
      method: "PUT",
      headers: h,
      body: resizedImage,
      dispatcher: agent,
    };

    const response = await fetch(body.writeUrl, requestOptions);
    await response.text();

    const requestOptionsThumb = {
      method: "PUT",
      headers: h,
      body: thumbnailImage,
      dispatcher: agent,
    };

    const responseThumb = await fetch(body.writeUrlThumb, requestOptionsThumb);
    await responseThumb.text();

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: body.jobId, status: "done" }),
    };
  } catch (error) {
    console.log("Error in image resize handler:", error);
    return { statusCode: 400, statusMessage: error.message };
  }
};

// Export the function
module.exports = { handle };
