import { json, LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import {
  Button,
  Card,
  IndexTable,
  Modal,
  Page,
  Tooltip
} from "@shopify/polaris";
import {
  PageDownIcon,
  PrintIcon
} from '@shopify/polaris-icons';
import { IndexTableHeading } from "@shopify/polaris/build/ts/src/components/IndexTable";
import { NonEmptyArray } from "@shopify/polaris/build/ts/src/types";
import { AWBForm } from "app/components/AWBForm";
import { prisma } from 'app/db.server';
import { createSamedayClient } from "app/service/client.service";

import { authenticate } from "app/shopify.server";
import { useCallback, useRef, useState } from "react";

const headings: NonEmptyArray<IndexTableHeading> = [
  { title: '#ID', alignment: 'start' },
  { title: 'Number', alignment: 'start' },
  { title: 'Total Price', alignment: 'start' },
  { title: 'Total Weight', alignment: 'start' },
  { title: 'Customer', alignment: 'start' },
  { title: 'Address', alignment: 'start' },
  { title: 'Sameday Location Delivery', alignment: 'center' },
  { title: 'Fulfilled', alignment: 'center' },
  { title: 'Status', alignment: 'center' },
  { title: 'AWB Number', alignment: 'start' },
  { title: 'Actions', alignment: 'center' },
];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;

  if (!shop) {
    throw new Response("⚠️ Shop parameter is required...", { status: 400 });
  }

  // Fetch Order AWBs from the database
  const orders = await prisma.orderAwb.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
  });

  return { orders };
};

const flattenFormData = (form: any) => {
  const flat: Record<string, any> = {};
  for (const key in form) {
    if (Array.isArray(form[key])) {
      form[key].forEach((item: any, idx: number) => {
        for (const subKey in item) {
          flat[`form[packages][${idx}][${subKey}]`] = item[subKey];
        }
      });
    } else {
      flat[`form[${key}]`] = form[key];
    }
  }
  return flat;
}

export const action = async ({ request }: any) => {
  console.log("\n==================== [AWB ACTION START] ====================\n");

  try {
    const { session } = await authenticate.admin(request);
    const shop = session.shop;
    if (!shop) {
      console.error("\n❌❌❌ [AWB ACTION ERROR] Shop not found in session.\n");
      return json({ error: "Shop not found" }, { status: 400 });
    }

    const client = await createSamedayClient(shop);
    const formData = await request.json();
    console.log("📦📦📦 Received JSON body:", formData);

    const orderId = formData.orderId;
    if (!orderId) {
      console.error("\n⚠️⚠️⚠️ [AWB ACTION ERROR] orderId missing from request.\n");
      return json({ error: "orderId is required" }, { status: 400 });
    }

    const { orderId: _, ...payloadData } = formData;

    console.log("🧹 Flattening payload data...");
    const flatPayloadData = flattenFormData(payloadData);
    console.log("📝📝📝 Flattened payload:", flatPayloadData);

    console.log("Sending request to Sameday API...");
    const samedayResponse = await client.postFormAwb(
      `/client/awb/${orderId}`,
      flatPayloadData
    );

    console.log("\n==================== [AWB ACTION] Sameday response:", samedayResponse);
    console.log("\n==================== [AWB ACTION END] =====================\n");

    if (samedayResponse.status === 200) {
      return json({ success: true, data: samedayResponse });
    } else {
      return json(
        {
          success: false,
          error: samedayResponse.body || "❌❌❌ Sameday API error ❌❌❌",
          status: samedayResponse.status,
        },
        { status: samedayResponse.status }
      );
    }
  } catch (error: any) {
    console.error("\n🔥🔥🔥 [AWB ACTION ERROR] Error occurred:", error, "\n");
    console.log("\n==================== [AWB ACTION END] =====================\n");
    return json({ error: error.message || "Unknown error" }, { status: 500 });
  }
};

export default function SamedayAwbs() {
  const { orders } = useLoaderData<typeof loader>();
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const awbFormRef = useRef<any>(null);

  const handleGenerateAWBClick = (order: any) => {
    setSelectedOrder(order);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
  }

  const rows = orders.map((item, index) => {
    return <IndexTable.Row
      id={item.orderId.toString()}
      key={item.orderId}
      position={index}
    >
      <IndexTable.Cell>{item.orderId}</IndexTable.Cell>
      <IndexTable.Cell>{item.name}</IndexTable.Cell>
      <IndexTable.Cell>{item.totalPrice} ({item.currency})</IndexTable.Cell>
      <IndexTable.Cell>{(Number(item.totalWeight) / 1000).toFixed(2)} KG</IndexTable.Cell>
      <IndexTable.Cell>{item.customerName}</IndexTable.Cell>
      <IndexTable.Cell>{item.customerAddress}</IndexTable.Cell>
      <IndexTable.Cell>TBD</IndexTable.Cell>
      <IndexTable.Cell>{item.isFulfilled ? '\u2714' : '\u274C'}</IndexTable.Cell>
      <IndexTable.Cell>{item.financialStatus}</IndexTable.Cell>
      <IndexTable.Cell>{item.awbNumber ? item.awbNumber :
        <Button tone="success" onClick={() => handleGenerateAWBClick(item)}>Generate</Button>
      }
      </IndexTable.Cell>
      <IndexTable.Cell>
        <div style={{ display: 'inline-flex', gap: '8px' }}>
          <Tooltip content="Print AWB" preferredPosition="above">
            <Button disabled={!item.awbNumber} icon={PrintIcon} onClick={() => printAWB(item.awbPdf, item.awbNumber)} />
          </Tooltip>
          <Tooltip content="Download AWB" preferredPosition="above">
            <Button disabled={!item.awbNumber} icon={PageDownIcon} onClick={() => downloadAWB(item.awbPdf, item.awbNumber)} />
          </Tooltip>
        </div>
      </IndexTable.Cell>
    </IndexTable.Row>
  });

  const handleAWBFormSubmit = () => {
    if (awbFormRef.current && selectedOrder) {
      const isValid = awbFormRef.current.validateForm();
      if (!isValid) {
        console.error("Form validation failed. Please complete all required fields.");
        return;
      }
      const formData = awbFormRef.current.getFormData();
      generateFormAWB(selectedOrder, formData);
      setModalOpen(false);
    }
  };

  // TODO: handle the printing properly
  const printAWB = useCallback((pdfLink: string, awbNumber: string) => {
    // idk if this works
    console.log(`Printing AWB: ${awbNumber}`);
    const printWindow = window.open(pdfLink);
    if (printWindow) {
      printWindow.onload = () => {
        printWindow.focus();
        printWindow.print();
      };
    } else {
      console.error("Could not open print window");
    }
  }, []);

  // TODO: handle the downloading properly
  const downloadAWB = useCallback((pdfLink: string, awbNumber: string) => {
    // idk if this works
    console.log(`Downloading AWB: ${awbNumber}...`);
    const link = document.createElement("a");
    link.href = pdfLink;
    link.download = `${awbNumber}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }, []);

  const generateFormAWB = async (order: any, formData: any) => {
    console.log("\n==================== [GENERATE AWB START] ====================\n");

    try {
      const payload: Record<string, any> = {
        form: {
          packageType: formData.packageType,
          nrOfParcels: formData.nrOfParcels,
          packages: formData.packages,
          county: formData.county || order.shipping_address.province,
          city: formData.city || order.shipping_address.city,
          repayment: formData.repayment,
          service: 0, //formData.service || 1,
          lockerFirstMile: formData.lockerFirstMile || null,
          insuredValue: formData.insuredValue,
          clientReference: formData.clientReference,
          observation: formData.observation,
          awbPayment: formData.awbPayment || 1,
        }
      };

      console.log("📦 [AWB] Payload to send:", payload);

      const response = await fetch(`/app/sameday/awbs`, {
        method: "POST",
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...payload.form,
          orderId: order.orderId,
        }),
      });

      console.log("🌐 [AWB] Request sent to /app/sameday/awbs");

      const text = await response.text();
      if (!response.ok) {
        console.error("❌ [AWB] Failed to create AWB. Status:", response.status);
        throw new Error("🔴 Failed to create AWB...");
      } else {
        console.log("✅ [AWB] AWB created! Response:", response.status);
        // TODO: update the order in the database with the new AWB number and PDF link or whatever the shitday API returns
      }

    } catch (error) {
      console.error("🔥 [AWB] Error creating AWB:", error);
    }
    console.log("\n==================== [GENERATE AWB END] =====================\n");
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'auto' }}>
      <Page title="Order AWBs" fullWidth>
        <p style={{ marginBottom: '20px' }}>This is the page where you can view your orders and their associated AWBs, track their status, and generate AWBs for your shipments.</p>
        <Card>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ flex: 1, overflowY: 'auto', overflowX: 'auto' }}>
              {/* The IndexTable component is used to display the list of orders */}
              <IndexTable
                resourceName={{ singular: 'order', plural: 'orders' }}
                itemCount={orders.length}
                headings={headings}
                selectable={false}
              >
                {rows}
              </IndexTable>
            </div>
          </div>
        </Card>
      </Page>
      <div>
        <Modal
          open={modalOpen}
          onClose={handleCloseModal}
          title="Create AWB"
          primaryAction={{
            content: 'Create AWB',
            onAction: handleAWBFormSubmit,
          }}
        >
          <Modal.Section>
            <p> Use this form to create the AWB for Order {selectedOrder?.name}. Please fill in all required fields. </p>
            <AWBForm
              ref={awbFormRef}
              initialCity='Cluj-Napoca'
              initialCounty='Cluj'
              initialClientReference={selectedOrder?.name} />
            {/* TODO: add the initial values for the form in the DB 
            + COD and any other data that needs to pre-populate the form
            */}
          </Modal.Section>
        </Modal>
      </div>
    </div>
  );
}
