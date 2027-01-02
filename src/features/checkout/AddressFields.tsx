import { useId, useState, type ReactNode } from 'react';
import { SelectControl } from '../../components/SelectControl';
import type { User } from '../../lib/api';
import { formText } from '../../lib/forms';
import type { Address } from '../orders/model';
import { field, fieldControl, fieldLegend as legend, fieldSet as formSection, optionalLabel as optional } from '../storefront/styles';

const districts: Record<string, string[]> = {
  Barishal: ['Barguna', 'Barishal', 'Bhola', 'Jhalokati', 'Patuakhali', 'Pirojpur'],
  Chattogram: ['Bandarban', 'Brahmanbaria', 'Chandpur', 'Chattogram', 'Cumilla', "Cox’s Bazar", 'Feni', 'Khagrachhari', 'Lakshmipur', 'Noakhali', 'Rangamati'],
  Dhaka: ['Dhaka', 'Faridpur', 'Gazipur', 'Gopalganj', 'Kishoreganj', 'Madaripur', 'Manikganj', 'Munshiganj', 'Narayanganj', 'Narsingdi', 'Rajbari', 'Shariatpur', 'Tangail'],
  Khulna: ['Bagerhat', 'Chuadanga', 'Jashore', 'Jhenaidah', 'Khulna', 'Kushtia', 'Magura', 'Meherpur', 'Narail', 'Satkhira'],
  Mymensingh: ['Jamalpur', 'Mymensingh', 'Netrokona', 'Sherpur'],
  Rajshahi: ['Bogura', 'Chapainawabganj', 'Joypurhat', 'Naogaon', 'Natore', 'Pabna', 'Rajshahi', 'Sirajganj'],
  Rangpur: ['Dinajpur', 'Gaibandha', 'Kurigram', 'Lalmonirhat', 'Nilphamari', 'Panchagarh', 'Rangpur', 'Thakurgaon'],
  Sylhet: ['Habiganj', 'Moulvibazar', 'Sunamganj', 'Sylhet'],
};

export function readAddress(data: FormData): Address {
  return {
    name: formText(data,'name'), phone: formText(data,'phone').replace(/[\s-]/g, ''),
    email: formText(data,'email'), street: formText(data,'street'),
    area: formText(data,'area'), district: formText(data,'district'), division: formText(data,'division'),
    postalCode: formText(data,'postalCode') || undefined,
  };
}

interface CheckoutContact {
  phone: string;
  email: string;
  onPhoneChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  showEmail: boolean;
}

export function AddressFields({ user, contact, verification, onDistrictChange, requireEmail = true }: { user?: User | null; contact?: CheckoutContact; verification?: ReactNode; onDistrictChange?: (district: string) => void; requireEmail?: boolean }) {
  const [division, setDivision] = useState('Dhaka');
  const addressId = useId();
  const pairedField = `${field} row-span-2 grid-rows-subgrid`;
  return <fieldset className={formSection}>
    <legend className={legend}>Contact and delivery</legend>
    <div className="grid gap-[.9rem] min-[621px]:grid-cols-2">
      <label className={pairedField}><span>Full name</span><input className={fieldControl} name="name" autoComplete="name" placeholder="আপনার পুরো নাম লিখুন" required minLength={2} maxLength={100} defaultValue={user?.name} /></label>
      <label className={pairedField}><span>Mobile number</span><input className={fieldControl} name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="১১ সংখ্যার মোবাইল নম্বর লিখুন" required maxLength={30}
        {...(contact ? { value: contact.phone, onChange: event => contact.onPhoneChange(event.currentTarget.value) } : { defaultValue: user?.phone ?? undefined })} /></label>
      {(!contact || contact.showEmail) && <label className={`${field} col-span-full`}>Email address{!requireEmail && <small className={optional}>Optional</small>}
        <input className={fieldControl} name="email" type="email" autoComplete="email" required={requireEmail} maxLength={180}
          {...(contact ? { value: contact.email, onChange: event => contact.onEmailChange(event.currentTarget.value) } : { defaultValue: user?.email ?? undefined })} />
      </label>}
      {verification && <div className="col-span-full">{verification}</div>}
      <label className={`${field} col-span-full`}>House, road and street address<input className={fieldControl} name="street" autoComplete="address-line1" placeholder="বাসা ও রাস্তার ঠিকানা লিখুন" required minLength={5} maxLength={120} /></label>
      <label className={`${field} col-span-full`}>Area or upazila<input className={fieldControl} name="area" autoComplete="address-line2" placeholder="এলাকা বা উপজেলার নাম লিখুন" required maxLength={100} /></label>
      <div className={pairedField}>
        <label htmlFor={`${addressId}-division`}>Division</label>
        <SelectControl id={`${addressId}-division`} className={fieldControl} name="division" value={division} onChange={(event) => setDivision(event.currentTarget.value)} autoComplete="address-level1" required>
          {Object.keys(districts).map((value) => <option key={value}>{value}</option>)}
        </SelectControl>
      </div>
      <div className={pairedField}>
        <label htmlFor={`${addressId}-district`}>District</label>
        <SelectControl id={`${addressId}-district`} className={fieldControl} name="district" onChange={event => onDistrictChange?.(event.target.value)} key={division} autoComplete="address-level2" required defaultValue="">
          <option value="">Select a district</option>
          {districts[division]?.map((value) => <option key={value}>{value}</option>)}
        </SelectControl>
      </div>
      <label className={field}>Postal code <small className={optional}>Optional</small>
        <input className={fieldControl} name="postalCode" autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} />
      </label>
    </div>
  </fieldset>;
}
