import { describe, it } from "node:test";
import { equal } from "node:assert/strict";
import { createSignedFatoraOrderId, verifySignedFatoraOrderId } from "./fatora-order.ts";

const USER_ID = "123e4567-e89b-12d3-a456-426614174000";
const SECRET = "test-only-signing-secret";

describe("Fatora order signatures", () => {
  it("binds a payment plan and account to the verified order", async () => {
    const orderId = await createSignedFatoraOrderId("coins_100", USER_ID, 1796860000000, SECRET);
    const verified = await verifySignedFatoraOrderId(orderId, SECRET);
    equal(verified?.plan, "coins_100");
    equal(verified?.userId, USER_ID);
  });

  it("rejects edited payment references before provider verification", async () => {
    const orderId = await createSignedFatoraOrderId("coins_100", USER_ID, 1796860000000, SECRET);
    equal(await verifySignedFatoraOrderId(orderId.replace("coins_100", "coins_1000"), SECRET), null);
    equal(await verifySignedFatoraOrderId(orderId, "different-secret"), null);
  });
});