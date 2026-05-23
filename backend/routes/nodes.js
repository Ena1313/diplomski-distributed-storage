const express = require('express');
const axios = require('axios');
const { dbAll, dbGet, dbRun } = require('../utils/dbHelpers');

const router = express.Router();

const healthClient = axios.create({
  timeout: 1000,
  validateStatus: () => true,
});

async function checkNodeRuntimeStatus(baseUrl, isActive) {
  if (Number(isActive) !== 1) {
    return {
      adminStatus: 'Inactive',
      runtimeStatus: 'Disabled',
      statusLabel: 'Inactive',
      isOnline: false,
    };
  }

  try {
    const response = await healthClient.get(`${baseUrl}/health`);

    if (response.status < 200 || response.status >= 300) {
      throw new Error('Health check failed');
    }

    return {
      adminStatus: 'Active',
      runtimeStatus: 'Online',
      statusLabel: 'Online',
      isOnline: true,
    };
  } catch {
    return {
      adminStatus: 'Active',
      runtimeStatus: 'Offline',
      statusLabel: 'Offline',
      isOnline: false,
    };
  }
}

async function enrichNodesWithRuntimeStatus(rows) {
  return Promise.all(
    rows.map(async (node) => {
      const runtime = await checkNodeRuntimeStatus(node.baseUrl, node.isActive);

      return {
        ...node,
        ...runtime,
      };
    })
  );
}

function normalizeOfflineNodeMetrics(nodes) {
  return nodes.map((node) => {
    if (!node.isOnline) {
      return {
        ...node,
        replicaCount: 0,
        uniqueSegmentCount: 0,
        uniqueFileCount: 0,
      };
    }

    return node;
  });
}

router.get('/nodes', async (req, res) => {
  try {
    const rows = await dbAll('SELECT * FROM nodes ORDER BY id DESC;');
    const enrichedRows = await enrichNodesWithRuntimeStatus(rows);

    return res.json(enrichedRows);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

router.get('/nodes/overview', async (req, res) => {
  try {
    const rows = await dbAll(
      `
        SELECT
          n.id,
          n.name,
          n.baseUrl,
          n.isActive,
          n.createdAt,
          COUNT(sr.id) AS replicaCount,
          COUNT(DISTINCT sr.segmentId) AS uniqueSegmentCount,
          COUNT(DISTINCT s.fileId) AS uniqueFileCount
        FROM nodes n
        LEFT JOIN segment_replicas sr ON sr.nodeName = n.name
        LEFT JOIN segments s ON s.id = sr.segmentId
        GROUP BY n.id, n.name, n.baseUrl, n.isActive, n.createdAt
        ORDER BY n.id DESC
      `
    );

    const enrichedRows = await enrichNodesWithRuntimeStatus(rows);
    const normalizedRows = normalizeOfflineNodeMetrics(enrichedRows);

    return res.json(normalizedRows);
  } catch (error) {
    return res.status(500).json({ error: error.message || String(error) });
  }
});

router.post('/nodes', async (req, res) => {
  try {
    const { name, baseUrl } = req.body;

    if (!name || !baseUrl) {
      return res.status(400).json({ error: 'name i baseUrl su obavezni' });
    }

    const normalizedName = name.trim();
    const normalizedBaseUrl = baseUrl.trim();

    const existingNode = await dbAll(
      'SELECT * FROM nodes WHERE name = ? OR baseUrl = ?;',
      [normalizedName, normalizedBaseUrl]
    );

    if (existingNode.length > 0) {
      return res.status(409).json({
        error: 'Node s tim imenom ili Base URL-om već postoji.',
      });
    }

    const runtime = await checkNodeRuntimeStatus(normalizedBaseUrl, 1);

    if (!runtime.isOnline) {
      return res.status(400).json({
        error: 'Node nije dostupan. Provjeri IP adresu, port i je li storage servis pokrenut.',
      });
    }

    const result = await dbRun(
      'INSERT INTO nodes (name, baseUrl, isActive) VALUES (?, ?, 1)',
      [normalizedName, normalizedBaseUrl]
    );

    return res.status(201).json({
      id: result.lastID,
      name: normalizedName,
      baseUrl: normalizedBaseUrl,
      isActive: 1,
      ...runtime,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

router.patch('/nodes/:id', async (req, res) => {
  try {
    const nodeId = Number(req.params.id);
    const { isActive } = req.body;

    if (isActive !== 0 && isActive !== 1) {
      return res.status(400).json({ error: 'isActive mora biti 0 ili 1' });
    }

    const result = await dbRun('UPDATE nodes SET isActive = ? WHERE id = ?', [isActive, nodeId]);
    return res.json({ updated: result.changes });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

//uklonjen node iz sustava zajedno sa njegovim metapodatcima o replikama. VM i fizički chunkovi mogu ostati, ali sustav ih više ne računa.
router.delete('/nodes/:id', async (req, res) => {
  try {
    const nodeId = Number(req.params.id);

    const node = await dbGet('SELECT name FROM nodes WHERE id = ?', [nodeId]);

    if (!node) {
      return res.status(404).json({ error: 'Node not found.' });
    }

    await dbRun('DELETE FROM segment_replicas WHERE nodeName = ?', [node.name]);

    const result = await dbRun('DELETE FROM nodes WHERE id = ?', [nodeId]);

    return res.json({
      deleted: result.changes,
      removedNode: node.name,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

module.exports = router;