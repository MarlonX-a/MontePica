import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addProductLine,
  buildAddToTablePayload,
  buildOrderEditPayload,
  changeLineQuantity,
  editorLinesFromOrder,
  editorTotalCents,
  editPrimaryAction,
  isOrderEdited,
  removeLine,
} from "./orderEditor.js";

const order = {
  version: 3,
  notes: "Sin cebolla",
  items: [
    {
      id: "i1",
      productId: "p1",
      quantity: 2,
      unitPriceCents: 650,
      notes: "Poco picante",
    },
    {
      id: "i2",
      productId: "p2",
      quantity: 1,
      unitPriceCents: 150,
      notes: null,
    },
  ],
};
const names = new Map([
  ["p1", "Ceviche de pescado"],
  ["p2", "Limonada"],
]);

test("builds editor lines from the order with product names", () => {
  const lines = editorLinesFromOrder(order, names);

  assert.deepEqual(lines, [
    {
      productId: "p1",
      name: "Ceviche de pescado",
      quantity: 2,
      unitPriceCents: 650,
      notes: "Poco picante",
    },
    {
      productId: "p2",
      name: "Limonada",
      quantity: 1,
      unitPriceCents: 150,
      notes: "",
    },
  ]);
});

test("a product missing from the catalog keeps a readable name", () => {
  const [line] = editorLinesFromOrder(order, new Map());

  assert.equal(line.name, "Producto sin nombre");
});

test("adding a new product appends one unit at its catalog price", () => {
  const lines = addProductLine(editorLinesFromOrder(order, names), {
    id: "p3",
    name: "Ceviche mixto",
    priceCents: 900,
  });

  assert.deepEqual(lines.at(-1), {
    productId: "p3",
    name: "Ceviche mixto",
    quantity: 1,
    unitPriceCents: 900,
    notes: "",
  });
});

test("adding a product already in the order adds one unit to its line", () => {
  const lines = addProductLine(editorLinesFromOrder(order, names), {
    id: "p2",
    name: "Limonada",
    priceCents: 150,
  });

  assert.equal(lines.length, 2);
  assert.equal(lines[1].quantity, 2);
});

test("changing a quantity never goes below one or above 999", () => {
  const lines = editorLinesFromOrder(order, names);

  assert.equal(changeLineQuantity(lines, "p2", -1)[1].quantity, 1);
  assert.equal(changeLineQuantity(lines, "p1", 1)[0].quantity, 3);
  const many = [{ ...lines[0], quantity: 999 }];
  assert.equal(changeLineQuantity(many, "p1", 1)[0].quantity, 999);
});

test("line operations return new arrays and keep the original intact", () => {
  const lines = editorLinesFromOrder(order, names);

  changeLineQuantity(lines, "p1", 1);
  removeLine(lines, "p1");

  assert.equal(lines.length, 2);
  assert.equal(lines[0].quantity, 2);
});

test("removing a line drops only that product", () => {
  const lines = removeLine(editorLinesFromOrder(order, names), "p1");

  assert.deepEqual(
    lines.map((line) => line.productId),
    ["p2"],
  );
});

test("the estimated total adds quantity times unit price", () => {
  assert.equal(
    editorTotalCents(editorLinesFromOrder(order, names)),
    2 * 650 + 150,
  );
});

test("builds the same payload shape as the client edit, with the expected version", () => {
  const lines = changeLineQuantity(editorLinesFromOrder(order, names), "p1", 1);

  const result = buildOrderEditPayload(lines, {
    notes: "  Sin cebolla  ",
    expectedVersion: 3,
  });

  assert.deepEqual(result, {
    payload: {
      items: [
        { productId: "p1", quantity: 3, notes: "Poco picante" },
        { productId: "p2", quantity: 1 },
      ],
      notes: "Sin cebolla",
      expectedVersion: 3,
    },
  });
});

test("an empty order note is sent as empty text so it can be cleared", () => {
  const { payload } = buildOrderEditPayload(
    editorLinesFromOrder(order, names),
    { notes: "   ", expectedVersion: 3 },
  );

  assert.equal(payload.notes, "");
});

test("an order cannot be saved without products", () => {
  const result = buildOrderEditPayload([], { notes: "", expectedVersion: 3 });

  assert.equal(result.payload, undefined);
  assert.match(result.error, /al menos un producto/);
});

test("an order note over 500 characters is rejected", () => {
  const result = buildOrderEditPayload(editorLinesFromOrder(order, names), {
    notes: "x".repeat(501),
    expectedVersion: 3,
  });

  assert.match(result.error, /500/);
});

test("more than 100 different products are rejected", () => {
  const lines = Array.from({ length: 101 }, (_, index) => ({
    productId: `p${index}`,
    name: "Producto",
    quantity: 1,
    unitPriceCents: 100,
    notes: "",
  }));

  assert.match(
    buildOrderEditPayload(lines, { notes: "", expectedVersion: 1 }).error,
    /100/,
  );
});

test("detects whether the editor changed anything", () => {
  const lines = editorLinesFromOrder(order, names);

  assert.equal(isOrderEdited(order, lines, "Sin cebolla"), false);
  assert.equal(
    isOrderEdited(order, changeLineQuantity(lines, "p1", 1), "Sin cebolla"),
    true,
  );
  assert.equal(
    isOrderEdited(order, removeLine(lines, "p2"), "Sin cebolla"),
    true,
  );
  assert.equal(isOrderEdited(order, lines, "Con cebolla"), true);
});

test("the editor offers to cancel when every product was removed", () => {
  assert.equal(editPrimaryAction(order, [], "Sin cebolla"), "cancel");
});

test("the editor saves only when something changed", () => {
  const lines = editorLinesFromOrder(order, names);

  assert.equal(editPrimaryAction(order, lines, "Sin cebolla"), "none");
  assert.equal(
    editPrimaryAction(order, changeLineQuantity(lines, "p1", 1), "Sin cebolla"),
    "save",
  );
});

test("adding to the table sends who the order is for, the items and the note", () => {
  const lines = addProductLine([], { id: "p9", name: "Agua", priceCents: 100 });

  const result = buildAddToTablePayload(lines, {
    participantId: "part-1",
    notes: " Con hielo ",
  });

  assert.deepEqual(result, {
    payload: {
      participantId: "part-1",
      items: [{ productId: "p9", quantity: 1 }],
      notes: "Con hielo",
    },
  });
});

test("adding to the table leaves out an empty note", () => {
  const lines = addProductLine([], { id: "p9", name: "Agua", priceCents: 100 });

  const { payload } = buildAddToTablePayload(lines, {
    participantId: "part-1",
    notes: "  ",
  });

  assert.equal("notes" in payload, false);
});

test("adding to the table requires choosing the client and at least one product", () => {
  const lines = addProductLine([], { id: "p9", name: "Agua", priceCents: 100 });

  assert.match(
    buildAddToTablePayload(lines, { participantId: null, notes: "" }).error,
    /para quién/,
  );
  assert.match(
    buildAddToTablePayload([], { participantId: "part-1", notes: "" }).error,
    /al menos un producto/,
  );
});
