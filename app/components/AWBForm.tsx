import { Checkbox, Form, FormLayout, Select, TextField } from "@shopify/polaris";
import { countiesAndCities } from "app/lib/sameday/locations";
import { PackageType, AwbPaymentType } from "app/lib/sameday/requests/post-awb";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useState } from "react";

// TODO: get this from the DB or API
const serviceOptions = [
  { label: "24h", value: "24h" },
  { label: "Locker Nextday", value: "locker-nextday" },
];

const packageTypeOptions = Object.keys(PackageType)
  .filter(key => isNaN(Number(key)))
  .map(key => ({
    label: key,
    value: PackageType[key as keyof typeof PackageType].toString(),
  }));

const awbPaymentOptions = Object.keys(AwbPaymentType)
  .filter(key => isNaN(Number(key)))
  .map(key => ({
    label: key,
    value: AwbPaymentType[key as keyof typeof AwbPaymentType].toString(),
  }));

type AWBFormProps = {
  initialCounty?: keyof typeof countiesAndCities | "";
  initialCity?: string;
  initialClientReference: string;
};

export const AWBForm = forwardRef(({ initialCounty = "", initialCity = "", initialClientReference = "" }: AWBFormProps, ref) => {
  const [packageType, setPackageType] = useState<PackageType>(PackageType.PARCEL); // Default to PARCEL
  const [nrOfParcels, setNrOfParcels] = useState(1);
  const [packages, setPackages] = useState([{ weight: 1, width: 0, height: 0, length: 0 }]);
  const [county, setCounty] = useState<keyof typeof countiesAndCities | "">(initialCounty);
  const [city, setCity] = useState(initialCity);
  const [repayment, setRepayment] = useState(0); // Cash on Delivery amount
  const [service, setService] = useState("24h"); // Default to "24h" - TODO: should be pulled from the Services API & logic needs to be updated TODO trebuie sa fie enum
  const [lockerFirstMile, setLockerFirstMile] = useState(false); // Personal delivery to Easybox
  const [insuredValue, setInsuredValue] = useState(0);
  const [clientReference, setClientReference] = useState(initialClientReference);
  const [observation, setObservation] = useState("");
  const [awbPayment, setAwbPayment] = useState(AwbPaymentType.CLIENT);

  const [errors, setErrors] = useState({
    numOfPackages: false,
    parcelWeight: false,
    parcelWidth: false,
    parcelHeight: false,
    parcelLength: false,
    county: false,
    city: false,
  });

  const handlePackageTypeChange = useCallback((value: string) => setPackageType(Number(value) as PackageType), []);
  const handleNrOfParcelsChange = useCallback((value: string) => {
    const newNum = Math.max(1, Number(value));
    setNrOfParcels(newNum);
    setPackages((prev) => {
      if (newNum > prev.length) {
        return [
          ...prev,
          ...Array(newNum - prev.length).fill({ weight: 1, width: 0, height: 0, length: 0 }),
        ];
      } else {
        return prev.slice(0, newNum);
      }
    });
  }, []);
  const handlePackageFieldChange = (index: number, field: keyof typeof packages[0], value: string) => {
    setPackages((prev) =>
      prev.map((pkg, i) =>
        i === index ? { ...pkg, [field]: Number(value) } : pkg
      )
    );
  };
  const handleRepayment = useCallback((value: string) => setRepayment(Number(value)), []);
  const handleServiceChange = useCallback((value: string) => setService(value), []);
  const handleLockerFirstMileChange = useCallback((newChecked: boolean) => setLockerFirstMile(newChecked), []);
  const handleInsuredValueChange = useCallback((value: string) => setInsuredValue(Number(value)), []);
  const handleClientReferenceChange = useCallback((value: string) => setClientReference(value), []);
  const handleObservationChange = useCallback((value: string) => setObservation(value), []);
  const handleAwbPaymentChange = useCallback((value: string) => setAwbPayment(Number(value) as AwbPaymentType), []);

  const validateForm = () => {
    const newErrors = {
      numOfPackages: nrOfParcels <= 0,
      parcelWeight: packages.some((p) => p.weight <= 0),
      parcelWidth: packages.some((p) => p.width <= 0),
      parcelHeight: packages.some((p) => p.height <= 0),
      parcelLength: packages.some((p) => p.length <= 0),
      county: !county,
      city: !city,
    };
    setErrors(newErrors);
    return !Object.values(newErrors).some((error) => error);
  };

  useEffect(() => {
    setCounty(initialCounty);
    setCity(initialCity);
    console.log("Setting initial county:", initialClientReference);
    setClientReference(initialClientReference);
  }, [initialCounty, initialCity, initialClientReference]);

  useImperativeHandle(ref, () => ({
    getFormData: () => ({
      packageType,
      nrOfParcels,
      packages,
      county,
      city,
      repayment,
      service,
      lockerFirstMile,
      insuredValue,
      clientReference,
      observation,
      awbPayment,
    }),
    validateForm,
  }));


  return (
    <Form onSubmit={() => { }} method="post">
      <FormLayout>
        <Select
          label="Package type"
          options={packageTypeOptions}
          onChange={handlePackageTypeChange}
          value={packageType.toString()}
          requiredIndicator
        />

        <TextField
          label="No. of Packages"
          type="number"
          value={nrOfParcels.toString()}
          onChange={handleNrOfParcelsChange}
          autoComplete="off"
          requiredIndicator
          error={errors.numOfPackages ? "Number of packages must be greater than 0." : undefined}
        />
        {packages.map((pkg, idx) => (
          <FormLayout.Group condensed key={idx}>
            <TextField
              label={`Weight (kg)${packages.length > 1 ? ` #${idx + 1}` : ""}`}
              type="number"
              value={pkg.weight.toString()}
              onChange={(value) => handlePackageFieldChange(idx, "weight", value)}
              autoComplete="off"
              requiredIndicator
              error={errors.parcelWeight && pkg.weight <= 0 ? "Required" : undefined}
            />
            <TextField
              label={`Width (cm)${packages.length > 1 ? ` #${idx + 1}` : ""}`}
              type="number"
              value={pkg.width.toString()}
              onChange={(value) => handlePackageFieldChange(idx, "width", value)}
              autoComplete="off"
              requiredIndicator
              error={errors.parcelWidth && pkg.width <= 0 ? "Required" : undefined}
            />
            <TextField
              label={`Height (cm)${packages.length > 1 ? ` #${idx + 1}` : ""}`}
              type="number"
              value={pkg.height.toString()}
              onChange={(value) => handlePackageFieldChange(idx, "height", value)}
              autoComplete="off"
              requiredIndicator
              error={errors.parcelHeight && pkg.height <= 0 ? "Required" : undefined}
            />
            <TextField
              label={`Length (cm)${packages.length > 1 ? ` #${idx + 1}` : ""}`}
              type="number"
              value={pkg.length.toString()}
              onChange={(value) => handlePackageFieldChange(idx, "length", value)}
              autoComplete="off"
              requiredIndicator
              error={errors.parcelLength && pkg.length <= 0 ? "Required" : undefined}
            />
          </FormLayout.Group>
        ))}

        <FormLayout.Group>
          <Select
            label="County"
            options={[
              { label: "Select a county", value: "" },
              ...Object.keys(countiesAndCities).map((county) => ({
                label: county,
                value: county,
              })),
            ]}
            value={county}
            onChange={(value) => {
              setCounty(value as keyof typeof countiesAndCities | "");
              setCity("");
            }}
            requiredIndicator
            error={errors.county ? "County is required." : undefined}
          />

          <Select
            label="City"
            options={[
              { label: "Select a city", value: "" },
              ...(county && countiesAndCities[county as keyof typeof countiesAndCities]
                ? countiesAndCities[county].map((city) => ({
                  label: city,
                  value: city,
                }))
                : []),
            ]}
            value={city}
            onChange={(value) => setCity(value)}
            disabled={!county}
            requiredIndicator
            error={errors.city ? "City is required." : undefined}
          />
        </FormLayout.Group>

        <TextField
          label="Cash on Delivery Amount (RON)"
          type="number"
          value={repayment.toString()}
          onChange={handleRepayment}
          autoComplete="off"
        />
        <Select
          label="Services"
          options={serviceOptions}
          onChange={handleServiceChange}
          value={service}
        />

        <Checkbox
          label="Personal Delivery to Easybox"
          checked={lockerFirstMile}
          onChange={handleLockerFirstMileChange}
        />
        <p> Enable this field only if you want personal delivery to easybox.</p>


        <TextField
          label="Insured Value (RON)"
          type="number"
          value={insuredValue.toString()}
          onChange={handleInsuredValueChange}
          autoComplete="off"
        />
        <p>Complete this field if you want to insure your order.</p>


        <TextField
          label="Client Reference"
          value={clientReference}
          onChange={handleClientReferenceChange}
          autoComplete="off"
        />

        <TextField
          label="Observation"
          type="text"
          value={observation}
          onChange={handleObservationChange}
          autoComplete="off"
          multiline
        />

        <Select
          label="Awb Payment"
          options={awbPaymentOptions}
          onChange={handleAwbPaymentChange}
          value={awbPayment.toString()}
        />
      </FormLayout>
    </Form >
  );
});