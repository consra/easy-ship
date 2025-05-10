import { LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import {
  Button,
  Card,
  Frame,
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

import { SamedayClient } from "app/lib/sameday/client";
import { AwbPaymentType, SamedayPostAwbRequest } from "app/lib/sameday/requests/post-awb";
import { authenticate } from "app/shopify.server";
import { useCallback, useRef, useState } from "react";

const headings: NonEmptyArray<IndexTableHeading> = [
  { title: 'Order', alignment: 'start' },
  { title: 'Total Price', alignment: 'start' },
  { title: 'Total Weight', alignment: 'start' },
  { title: 'Customer', alignment: 'start' },
  { title: 'Address', alignment: 'start' },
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

  // fetch Order AWBs from the database
  const orders = await prisma.orderAwb.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
  });

  return { orders };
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
      <IndexTable.Cell>{item.name}</IndexTable.Cell>
      <IndexTable.Cell>{item.totalPrice} ({item.currency})</IndexTable.Cell>
      <IndexTable.Cell>{item.totalWeight}</IndexTable.Cell>
      <IndexTable.Cell>{item.customerName}</IndexTable.Cell>
      <IndexTable.Cell>{item.customerAddress}</IndexTable.Cell>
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
      generateAWB(selectedOrder, formData);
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


  const generateAWB = async (order: any, formData: any) => {
    console.log("Generating AWB with data:", order, formData);
    try {
      const awbRequest = new SamedayPostAwbRequest(
        101, // pickupPointId - TODO where from?? - this is mandatory; type int
        111, // contactPersonId - TODO where from?? - this is mandatory; type int; nullable, but still required
        formData.packageType, // mandatory; type PackageType
        formData.parcelsDimensions, // mandatory; type ParcelDimensionsObject[]
        1, // Service ID; mandatory; TODO where from??
        AwbPaymentType.CLIENT, // AWB payment type; mandatory; Cine plateste: 1 - clientul 2 - destinatarul 3 - tertul; pe SDK doar CLIENT este supported
        { // awb recipient
          city: order.shipping_address.city,
          county: order.shipping_address.province,
          address: order.shipping_address.address1,
          name: order.shipping_address.name,
          phone: order.shipping_address.phone,
          company: {
            name: order.shipping_address.company,
            cui: order.shipping_address.cui,
            onrcNumber: order.shipping_address.onrc,
            iban: order.shipping_address.iban,
            bank: order.shipping_address.bank,
          },
          postalCode: order.shipping_address.zip,
          email: order.email,
        },
        formData.insuredValue, // insured value; mandatory; type int; e pe formular
        formData.codAmount, // cash on delivery amount; mandatory; type int; e pe formular; 
        // valoare de ramburs, se trimite 0 daca nu avem ramburs
        null, // cashOnDeliveryCollector; in documentul de pe digi.ro exista explicatia de mai jos pentru campul cashOnDeliveryReturns (care cred eu ca s-ar putea sa fie acelasi lucru):
        /*
        cine incaseaza rambursul; parametrul este optional are valoare default 1 si se considera ca
        rambursul se va plati catre client; se trimite 0 pentru tert, 1 pentru client; daca se trimite 0 pentru
        tert se va valida ca ridicare se face deasemenea de la un tert.
        */
        null, // thirdPartyPickup; pe php sdk este cerut sub forma unui entityobject, dar pe digi.ro este cerut ca 0 sau 1 cu urmatoarea explicatie:
        // daca se doreste ridicare de la un tert si nu de la un punct de ridicare client se trimite 1, altfel se trimite mereu 0
        // TODO: trebuie sa il luam de undeva de pe form? 
        [], // serviceTaxIds; optional pe digi.ro, dar mandatory in php sdk
        // explicatia de pe digi.ro este: optional; specific pt. diversi clienti
        null, // deliveryIntervalServiceType; 
        // explicatia de pe digi.ro: optional; specific pentru serviciul 3H, interval de livrare 1 pentru 10-13, 2 pentru 14-17 pentru 3 for 19-22
        formData.clientReference, // reference; acest field exista in php sdk, dar nu este mentionat pe digi.ro; dar exista pe form drept clientReference
        formData.observation, // observation; optional; type string; vine de pe formular
        formData.priceObservation, // price observation; optional; type string; vine de pe formular
        null, // client observation; optional; type string; nu e pe formular
        null, // locker first mile; optional; type string; nu e pe formular si nici nu stiu ce ar trebui sa reprezinte; nu e nici pe digi.ro
        null, // locker last mile; optional; type string; nu e pe formular si nici nu stiu ce ar trebui sa reprezinte; nu e nici pe digi.ro
        null, // ooh first mile; optional; type string; nu e pe formular si nici nu stiu ce ar trebui sa reprezinte; nu e nici pe digi.ro
        null, // ooh last mile; optional; type string; nu e pe formular si nici nu stiu ce ar trebui sa reprezinte; nu e nici pe digi.ro
        formData.currency // currency; e pe formular
      );

      // const client = new SamedayClient(
      //   process.env.SAMEDAY_USERNAME || "test",
      //   process.env.SAMEDAY_PASSWORD || "test",
      //   process.env.SAME_DAY_API_URL || "http://localhost:5001",
      //   "Shopify App",
      //   "1.0.0",
      //   shop
      // );

      // send the request to create the AWB
      // const response = await client.postAwb(awbRequest);

      // console.log("AWB Response:", response);

      // update AWB data to the database based on the response

      // await prisma.orderAwb.update({
      //   where: {
      //     orderId: order.orderId,
      //     shop,
      //   },
      //   data: {
      //     awbNumber: response.getAwbNumber(),
      //     awbPdf: response.getPdfLink(),
      //   },
      // });
      // TODO: then the list of AWBs should be updated
    } catch (error) {
      console.error("Error creating AWB:", error);
    }
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Page title="Order AWBs" fullWidth>
        <p style={{ marginBottom: '20px' }}>This is the page where you can view your orders and their associated AWBs, track their status, and generate AWBs for your shipments.</p>
        <Card>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ flex: 1, overflowY: 'auto' }}>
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
      <div style={{ height: '500px' }}>
        <Frame>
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
              <AWBForm ref={awbFormRef} />
            </Modal.Section>
          </Modal>
        </Frame>
      </div>
    </div>
  );
}
