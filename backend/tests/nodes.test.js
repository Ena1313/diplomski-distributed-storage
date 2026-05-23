const express = require("express");
const http = require("http");

jest.mock("axios", () => ({
    create: jest.fn(),
}));

jest.mock("../utils/dbHelpers", () => ({
    dbAll: jest.fn(),
    dbRun: jest.fn(),
}));

const axios = require("axios");
const { dbAll, dbRun } = require("../utils/dbHelpers");

const mockHealthGet = jest.fn();

axios.create.mockReturnValue({
    get: mockHealthGet,
});

const nodesRouter = require("../routes/nodes");

function createTestServer() {
    const app = express();
    app.use(express.json());
    app.use("/", nodesRouter);

    return new Promise((resolve) => {
        const server = app.listen(0, () => resolve(server));
    });
}

function requestJson(server, method, path, body) {
    return new Promise((resolve, reject) => {
        const data = body ? JSON.stringify(body) : null;

        const options = {
            hostname: "127.0.0.1",
            port: server.address().port,
            path,
            method,
            headers: {
                "Content-Type": "application/json",
            },
        };

        if (data) {
            options.headers["Content-Length"] = Buffer.byteLength(data);
        }

        const req = http.request(options, (res) => {
            let responseBody = "";

            res.on("data", (chunk) => {
                responseBody += chunk;
            });

            res.on("end", () => {
                resolve({
                    status: res.statusCode,
                    body: responseBody ? JSON.parse(responseBody) : null,
                });
            });
        });

        req.on("error", reject);

        if (data) {
            req.write(data);
        }

        req.end();
    });
}

describe("POST /nodes", () => {
    let server;

    beforeAll(async () => {
        server = await createTestServer();
    });

    afterAll(() => {
        server.close();
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("adds a new node when name and baseUrl are unique and node is reachable", async () => {
        dbAll.mockResolvedValueOnce([]);
        mockHealthGet.mockResolvedValueOnce({ status: 200 });
        dbRun.mockResolvedValueOnce({ lastID: 3, changes: 1 });

        const response = await requestJson(server, "POST", "/nodes", {
            name: "node-3",
            baseUrl: "http://192.168.56.13:4001",
        });

        expect(response.status).toBe(201);
        expect(response.body.name).toBe("node-3");
        expect(response.body.baseUrl).toBe("http://192.168.56.13:4001");
        expect(response.body.statusLabel).toBe("Online");
        expect(response.body.isOnline).toBe(true);
        expect(mockHealthGet).toHaveBeenCalledWith("http://192.168.56.13:4001/health");

        expect(dbRun).toHaveBeenCalledWith(
            "INSERT INTO nodes (name, baseUrl, isActive) VALUES (?, ?, 1)",
            ["node-3", "http://192.168.56.13:4001"]
        );
    });

    test("rejects node when name or baseUrl already exists", async () => {
        dbAll.mockResolvedValueOnce([
            {
                id: 3,
                name: "node-3",
                baseUrl: "http://192.168.56.13:4001",
            },
        ]);

        const response = await requestJson(server, "POST", "/nodes", {
            name: "node-3",
            baseUrl: "http://192.168.56.13:4001",
        });

        expect(response.status).toBe(409);
        expect(response.body.error).toBe("Node s tim imenom ili Base URL-om već postoji.");
        expect(mockHealthGet).not.toHaveBeenCalled();
        expect(dbRun).not.toHaveBeenCalled();
    });

    test("rejects node when it is not reachable", async () => {
        dbAll.mockResolvedValueOnce([]);
        mockHealthGet.mockRejectedValueOnce(new Error("connect EHOSTUNREACH"));

        const response = await requestJson(server, "POST", "/nodes", {
            name: "node-3",
            baseUrl: "http://192.168.56.13:4001",
        });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe(
            "Node nije dostupan. Provjeri IP adresu, port i je li storage servis pokrenut."
        );

        expect(dbRun).not.toHaveBeenCalled();
    });

    test("rejects request when name or baseUrl is missing", async () => {
        const response = await requestJson(server, "POST", "/nodes", {
            name: "node-3",
        });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe("name i baseUrl su obavezni");
        expect(dbRun).not.toHaveBeenCalled();
    });
});