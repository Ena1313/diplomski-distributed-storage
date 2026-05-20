const axios = require("axios");

const readClient = axios.create({
    timeout: 1000,
});

const writeClient = axios.create({
    timeout: 15000,
});

const deleteClient = axios.create({
    timeout: 5000,
});

async function storeSegmentOnNode(nodeBaseUrl, fileId, chunkName, chunkBuffer) {
    const res = await writeClient.post(`${nodeBaseUrl}/store-segment`, {
        fileId,
        chunkName,
        contentBase64: chunkBuffer.toString("base64"),
    });

    return res.data;
}

async function fetchSegmentFromNode(nodeBaseUrl, fileId, chunkName) {
    const res = await readClient.get(`${nodeBaseUrl}/segment`, {
        params: { fileId, chunkName },
    });

    return Buffer.from(res.data.contentBase64, "base64");
}

async function deleteSegmentFromNode(nodeBaseUrl, fileId, chunkName) {
    const res = await deleteClient.delete(`${nodeBaseUrl}/segment`, {
        params: { fileId, chunkName },
    });

    return res.data;
}

module.exports = {
    storeSegmentOnNode,
    fetchSegmentFromNode,
    deleteSegmentFromNode,
};