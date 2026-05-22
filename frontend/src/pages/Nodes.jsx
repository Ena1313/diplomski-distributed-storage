import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import AddIcon from "@mui/icons-material/Add";
import api, { fetchNodesOverview } from "../services/api";

const PRIMARY_GREEN = "#495a47";
const LIGHT_GREEN = "#eef3ee";
const BORDER_GREEN = "#cfd8cf";

function StatusChip({ statusLabel }) {
  const isOnline = statusLabel === "Online";
  const isOffline = statusLabel === "Offline";

  return (
    <Chip
      label={statusLabel}
      size="small"
      sx={{
        fontWeight: 600,
        borderRadius: 2,
        color: isOnline ? "#1f5f3a" : isOffline ? "#8a5a00" : "#7a1f1f",
        backgroundColor: isOnline
          ? "#e7f5ec"
          : isOffline
            ? "#fff4d6"
            : "#fdecec",
      }}
    />
  );
}

function Nodes() {
  const [nodes, setNodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [rebalanceResult, setRebalanceResult] = useState(null);

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newNode, setNewNode] = useState({
    name: "",
    baseUrl: "",
  });

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const showSnackbar = (message, severity = "success") => {
    setSnackbar({
      open: true,
      message,
      severity,
    });
  };

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const nodesData = await fetchNodesOverview();
      setNodes(nodesData);
    } catch (error) {
      console.error("Error fetching nodes overview:", error);
      showSnackbar("Failed to load node overview data.", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleNode = async (node) => {
    try {
      await api.patch(`/nodes/${node.id}`, {
        isActive: Number(node.isActive) === 1 ? 0 : 1,
      });

      await loadData();
      showSnackbar("Node status updated.", "success");
    } catch (error) {
      console.error("Error updating node:", error);
      showSnackbar("Failed to update node.", "error");
    }
  };

  const handleRemoveNode = async (node) => {
    try {
      await api.delete(`/nodes/${node.id}`);
      await loadData();
      showSnackbar("Node removed from system.", "success");
    } catch (error) {
      console.error("Error removing node:", error);
      showSnackbar("Failed to remove node.", "error");
    }
  };

  const handleAddNode = async () => {
    try {
      const name = newNode.name.trim();
      const baseUrl = newNode.baseUrl.trim();

      if (!name || !baseUrl) {
        showSnackbar("Name and Base URL are required.", "error");
        return;
      }

      await api.post("/nodes", {
        name,
        baseUrl,
      });

      setAddDialogOpen(false);
      setNewNode({
        name: "",
        baseUrl: "",
      });

      await loadData();
      showSnackbar("Node added successfully.", "success");
    } catch (error) {
      console.error("Error adding node:", error);

      const message =
        error.response?.data?.error || "Failed to add node.";

      showSnackbar(message, "error");
    }
  };

  const handleRebalance = async () => {
    try {
      const res = await api.post("/rebalance");
      setRebalanceResult(res.data);
      await loadData();
      showSnackbar("Rebalance completed.", "success");
    } catch (error) {
      console.error("Error rebalancing cluster:", error);
      showSnackbar("Failed to rebalance cluster.", "error");
    }
  };

  const filteredNodes = useMemo(() => {
    return nodes.filter((node) => {
      if (statusFilter === "all") return true;
      if (statusFilter === "online") return node.statusLabel === "Online";
      if (statusFilter === "offline") return node.statusLabel === "Offline";
      if (statusFilter === "inactive") return node.statusLabel === "Inactive";
      return true;
    });
  }, [nodes, statusFilter]);

  if (loading) {
    return (
      <Paper
        sx={{
          p: 4,
          borderRadius: 3,
          border: `1px solid ${BORDER_GREEN}`,
        }}
      >
        <Typography sx={{ color: PRIMARY_GREEN, fontWeight: 600 }}>
          Loading nodes...
        </Typography>
      </Paper>
    );
  }

  return (
    <Stack spacing={4}>
      <Paper
        sx={{
          p: 3,
          borderRadius: 3,
          border: `1px solid ${BORDER_GREEN}`,
          background: "linear-gradient(180deg, #ffffff 0%, #f5f8f5 100%)",
          boxShadow: "0 4px 14px rgba(0,0,0,0.05)",
        }}
      >
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", md: "center" }}
          spacing={2}
        >
          <Box>
            <Typography
              variant="h4"
              sx={{ fontWeight: 700, color: PRIMARY_GREEN, mb: 0.5 }}
            >
              Nodes
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Manage storage nodes, filter by runtime status and rebalance the cluster
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setAddDialogOpen(true)}
              sx={{
                textTransform: "none",
                borderRadius: 2,
                backgroundColor: PRIMARY_GREEN,
                "&:hover": {
                  backgroundColor: "#3d4d3b",
                },
              }}
            >
              Add node
            </Button>

            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={loadData}
              sx={{
                textTransform: "none",
                borderRadius: 2,
                borderColor: PRIMARY_GREEN,
                color: PRIMARY_GREEN,
                "&:hover": {
                  borderColor: PRIMARY_GREEN,
                  backgroundColor: LIGHT_GREEN,
                },
              }}
            >
              Refresh
            </Button>
          </Stack>
        </Stack>
      </Paper>

      <Paper
        sx={{
          p: 3,
          borderRadius: 3,
          border: `1px solid ${BORDER_GREEN}`,
          boxShadow: "0 4px 14px rgba(0,0,0,0.05)",
        }}
      >
        <Stack
          direction={{ xs: "column", lg: "row" }}
          spacing={2}
          useFlexGap
          flexWrap="wrap"
          sx={{ mb: 3 }}
        >
          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel>Status filter</InputLabel>
            <Select
              value={statusFilter}
              label="Status filter"
              onChange={(e) => setStatusFilter(e.target.value)}
              sx={{ borderRadius: 2 }}
            >
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="online">Online</MenuItem>
              <MenuItem value="offline">Offline</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </Select>
          </FormControl>

          <Button
            variant="outlined"
            onClick={handleRebalance}
            sx={{
              textTransform: "none",
              borderRadius: 2,
              borderColor: PRIMARY_GREEN,
              color: PRIMARY_GREEN,
              "&:hover": {
                borderColor: PRIMARY_GREEN,
                backgroundColor: LIGHT_GREEN,
              },
            }}
          >
            Rebalance cluster
          </Button>
        </Stack>

        {rebalanceResult && (
          <Alert
            severity="success"
            sx={{
              mb: 3,
              borderRadius: 3,
              border: `1px solid ${BORDER_GREEN}`,
            }}
          >
            Rebalance finished. Files processed:{" "}
            {rebalanceResult.filesProcessed ?? rebalanceResult.results?.length ?? 0}
          </Alert>
        )}

        <Paper
          variant="outlined"
          sx={{
            overflow: "hidden",
            borderRadius: 3,
            borderColor: BORDER_GREEN,
          }}
        >
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: LIGHT_GREEN }}>
                <TableCell sx={{ fontWeight: 700 }}>ID</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Base URL</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Replicas</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Unique segments</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Files covered</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Actions</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {filteredNodes.map((node) => (
                <TableRow
                  key={node.id}
                  hover
                  sx={{
                    "&:last-child td": { borderBottom: 0 },
                  }}
                >
                  <TableCell>{node.id}</TableCell>
                  <TableCell sx={{ fontWeight: 500 }}>{node.name}</TableCell>
                  <TableCell>{node.baseUrl}</TableCell>
                  <TableCell>
                    <StatusChip statusLabel={node.statusLabel} />
                  </TableCell>
                  <TableCell>{node.replicaCount}</TableCell>
                  <TableCell>{node.uniqueSegmentCount}</TableCell>
                  <TableCell>{node.uniqueFileCount}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1}>
                      <Button
                        size="small"
                        variant="contained"
                        onClick={() => handleToggleNode(node)}
                        sx={{
                          textTransform: "none",
                          borderRadius: 2,
                          backgroundColor: PRIMARY_GREEN,
                          "&:hover": {
                            backgroundColor: "#3d4d3b",
                          },
                        }}
                      >
                        {Number(node.isActive) === 1 ? "Deactivate" : "Activate"}
                      </Button>

                      {node.name !== "node-1" && node.name !== "node-2" && (
                        <Button
                          size="small"
                          color="error"
                          variant="outlined"
                          onClick={() => handleRemoveNode(node)}
                          sx={{
                            textTransform: "none",
                            borderRadius: 2,
                          }}
                        >
                          Remove
                        </Button>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}

              {!filteredNodes.length && (
                <TableRow>
                  <TableCell colSpan={8}>
                    <Typography color="text.secondary" sx={{ py: 2 }}>
                      No nodes found.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>
      </Paper>

      <Dialog
        open={addDialogOpen}
        onClose={() => setAddDialogOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Add storage node</DialogTitle>

        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Node name"
              value={newNode.name}
              onChange={(e) =>
                setNewNode((prev) => ({
                  ...prev,
                  name: e.target.value,
                }))
              }
              placeholder="node-3"
              fullWidth
            />

            <TextField
              label="Base URL"
              value={newNode.baseUrl}
              onChange={(e) =>
                setNewNode((prev) => ({
                  ...prev,
                  baseUrl: e.target.value,
                }))
              }
              placeholder="http://192.168.56.13:4001"
              fullWidth
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setAddDialogOpen(false)}
            sx={{
              textTransform: "none",
              color: PRIMARY_GREEN,
            }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleAddNode}
            sx={{
              textTransform: "none",
              borderRadius: 2,
              backgroundColor: PRIMARY_GREEN,
              "&:hover": {
                backgroundColor: "#3d4d3b",
              },
            }}
          >
            Add node
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Stack>
  );
}

export default Nodes;