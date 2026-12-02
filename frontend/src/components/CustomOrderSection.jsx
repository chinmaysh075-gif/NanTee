import React, { useContext, useState } from 'react';
import api from '../services/api';
import { CartContext } from '../context/CartContext';
import { buildWhatsAppUrl, cleanPhone } from '../utils/nantee';

function CustomOrderSection() {
  const { showToast, publicConfig } = useContext(CartContext);
  const [form, setForm] = useState({
    name: '',
    whatsapp: '',
    size: '',
    colour: '',
    quantity: 1,
    brief: '',
    artwork: null,
  });
  const [invalid, setInvalid] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedEnquiry, setSubmittedEnquiry] = useState(null);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setInvalid((prev) => ({ ...prev, [name]: false }));

    if (files) {
      const file = files[0];
      if (file) {
        if (file.size > 10 * 1024 * 1024) {
          showToast('Please choose a file smaller than 10 MB.');
          e.target.value = '';
          return;
        }
        if (!/\.(png|jpe?g|pdf)$/i.test(file.name)) {
          showToast('Artwork must be a PNG, JPG or PDF file.');
          e.target.value = '';
          return;
        }
      }
      setForm((prev) => ({ ...prev, artwork: file || null }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanedPhone = cleanPhone(form.whatsapp);
    const qty = parseInt(form.quantity, 10);

    const nextInvalid = {
      name: !form.name.trim(),
      whatsapp: !cleanedPhone,
      size: !form.size,
      colour: !form.colour.trim(),
      quantity: !(qty >= 1),
      brief: !form.brief.trim(),
    };
    setInvalid(nextInvalid);

    if (Object.values(nextInvalid).some(Boolean)) {
      if (form.whatsapp && !cleanedPhone) {
        showToast('Please enter a valid 10-digit Indian mobile number.');
      } else {
        showToast('Please fill in your contact details, size, colour, quantity and print brief.');
      }
      return;
    }

    setSubmitting(true);
    try {
      const data = new FormData();
      data.append('name', form.name.trim());
      data.append('whatsapp', cleanedPhone);
      data.append('size', form.size);
      data.append('colour', form.colour.trim());
      data.append('quantity', String(qty));
      data.append('brief', form.brief.trim());
      if (form.artwork) {
        data.append('artwork', form.artwork);
      }

      const res = await api.post('/custom-enquiries', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setSubmittedEnquiry(res.data);
      showToast(`Custom enquiry ${res.data.enquiry_ref} saved!`);

      const waMsg = `NanTee custom T-shirt enquiry (${res.data.enquiry_ref})\nName: ${form.name.trim()}\nPhone: +91${cleanedPhone}\nSize: ${form.size}\nGarment colour: ${form.colour.trim()}\nQuantity: ${qty}\nArtwork filename: ${form.artwork ? form.artwork.name : 'Not attached'}\nPrint brief: ${form.brief.trim()}\nPlease advise print method, quote and timeline.`;
      setSubmittedEnquiry({ ...res.data, waUrl: buildWhatsAppUrl(waMsg, publicConfig?.whatsapp_number) });
    } catch (err) {
      const msg = err?.response?.data?.msg || 'Failed to submit custom enquiry.';
      showToast(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="custom" id="custom">
      <div>
        <div className="eyebrow">Your artwork, on your tee</div>
        <h2>
          Make it
          <br />
          personal.
        </h2>
        <p>
          Upload your design and tell us what you want printed. NanTee will review the artwork,
          confirm print method (DTF or screen print), garment, size, placement, price and
          delivery timeline before taking payment.
        </p>
        <p className="hint">
          For detailed or multi-colour artwork, DTF may be suitable. Screen printing may be more
          economical for larger quantities and simpler designs. Final method is confirmed after
          artwork review.
        </p>
      </div>

      <form className="upload-panel" onSubmit={handleSubmit} noValidate>
        <b>START A CUSTOM ORDER</b>

        <label className="field">
          Your name
          <input
            name="name"
            autoComplete="name"
            placeholder="Full name"
            className={invalid.name ? 'invalid' : ''}
            value={form.name}
            onChange={handleChange}
          />
        </label>

        <label className="field">
          WhatsApp number
          <input
            name="whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="10-digit mobile number"
            className={invalid.whatsapp ? 'invalid' : ''}
            value={form.whatsapp}
            onChange={handleChange}
          />
        </label>

        <label className="field">
          T-shirt size
          <select
            name="size"
            className={invalid.size ? 'invalid' : ''}
            value={form.size}
            onChange={handleChange}
          >
            <option value="">Choose size</option>
            <option value="S">S</option>
            <option value="M">M</option>
            <option value="L">L</option>
            <option value="XL">XL</option>
            <option value="XXL">XXL</option>
          </select>
        </label>

        <label className="field">
          Garment colour
          <input
            name="colour"
            placeholder="e.g. Black, white, beige"
            className={invalid.colour ? 'invalid' : ''}
            value={form.colour}
            onChange={handleChange}
          />
        </label>

        <label className="field">
          Quantity
          <input
            name="quantity"
            type="number"
            min="1"
            max="500"
            className={invalid.quantity ? 'invalid' : ''}
            value={form.quantity}
            onChange={handleChange}
          />
        </label>

        <label className="field">
          Upload artwork
          <input
            name="artwork"
            type="file"
            accept=".png,.jpg,.jpeg,.pdf"
            onChange={handleChange}
          />
        </label>
        <div id="fileLabel" className="hint">
          {form.artwork
            ? `Selected: ${form.artwork.name} (${(form.artwork.size / 1024 / 1024).toFixed(2)} MB)`
            : 'Accepted: PNG, JPG, PDF. Max 10 MB.'}
        </div>

        <label className="field">
          Print idea / placement
          <textarea
            name="brief"
            rows={3}
            placeholder="Front chest, full back, sleeve, colours, etc."
            className={invalid.brief ? 'invalid' : ''}
            value={form.brief}
            onChange={handleChange}
          />
        </label>

        <button className="btn" type="submit" disabled={submitting}>
          {submitting ? 'Submitting…' : 'Send custom enquiry ↗'}
        </button>

        {submittedEnquiry && (
          <div className="alert success" style={{ marginTop: '14px' }}>
            <div>
              <strong>Enquiry {submittedEnquiry.enquiry_ref} received!</strong> Our team will review
              your brief{submittedEnquiry.artwork_filename ? ` (${submittedEnquiry.artwork_filename})` : ''}.
            </div>
            {submittedEnquiry.waUrl && (
              <div style={{ marginTop: '8px' }}>
                <a
                  href={submittedEnquiry.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn sm secondary"
                >
                  Continue on WhatsApp ↗
                </a>
              </div>
            )}
          </div>
        )}

        <p className="hint">
          Your enquiry and artwork are saved directly to NanTee, and you can also continue in WhatsApp for instant updates.
        </p>
      </form>
    </section>
  );
}

export default CustomOrderSection;
