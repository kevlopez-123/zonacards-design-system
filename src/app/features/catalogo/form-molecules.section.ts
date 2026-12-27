import { ChangeDetectionStrategy, Component, computed, inject, input, signal, ViewEncapsulation } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { COUNTRIES, CountryCode, countryByCode } from '@zonacards/ui/core';
import { addDays, nowLocal, todayIso } from '@zonacards/ui/core';
import { fieldError } from '@zonacards/ui/core';
import { DateRangeValue, PhoneValue, zcValidators } from '@zonacards/ui/core';
import { ButtonDirective } from '@zonacards/ui/button';
import { IconComponent } from '@zonacards/ui/icon';
import { AutocompleteComponent, AutocompletePick } from '@zonacards/ui/autocomplete';
import { DateFieldComponent } from '@zonacards/ui/date-field';
import { DateRangeComponent, presetRange } from '@zonacards/ui/date-range';
import { DateStripComponent } from '@zonacards/ui/date-strip';
import { DateTimeFieldComponent } from '@zonacards/ui/datetime-field';
import { FieldComponent, InputDirective } from '@zonacards/ui/field';
import { RadioComponent, RadioGroupComponent } from '@zonacards/ui/radio';
import { SheetStack } from '@zonacards/ui/core';
import { ZcOption } from '@zonacards/ui/listbox';
import { MoneyFieldComponent } from '@zonacards/ui/money-field';
import { NumberFieldComponent } from '@zonacards/ui/number-field';
import { OverlayComponent } from '@zonacards/ui/overlay';
import { PhoneFieldComponent } from '@zonacards/ui/phone-field';
import { SelectComponent } from '@zonacards/ui/select';
import { UbigeoDistrict, UbigeoSelectComponent } from '@zonacards/ui/ubigeo';
import { LocationPickerComponent, ZcLatLng } from '@zonacards/ui/location-picker';
import { LegalConsentComponent, LegalDocument, LegalSheetComponent } from '@zonacards/ui/legal';
import { SupportInfo, SupportSheetComponent } from '@zonacards/ui/support';
import { IntroSlide, IntroSlidesComponent } from '@zonacards/ui/intro';
import { DeleteAccountComponent, DeletionRequest, DeletionSubmit } from '@zonacards/ui/delete-account';
import { BulkImportComponent } from '@zonacards/ui/bulk-import';
import { AudienceGroup, AudiencePerson, AudiencePickerComponent, AudienceValue, EMPTY_AUDIENCE } from '@zonacards/ui/audience-picker';
import { ImageAssignComponent, ZcAssignedImage, ZcImageTarget } from '@zonacards/ui/image-assign';
import { LinkedLocationComponent } from '@zonacards/ui/linked-location';
import { BulkColumn, BulkValues, MIME, downloadBlob, exportFileName, toPdf } from '@zonacards/ui/core';
import { TagsFieldComponent } from '@zonacards/ui/tags-field';
import { TaxIdFieldComponent } from '@zonacards/ui/tax-id-field';
import { TimeFieldComponent } from '@zonacards/ui/time-field';
import { ToastService } from '@zonacards/ui/toast';
import { DsSectionComponent } from './ds/ds-layout';

// Datos de ejemplo del catálogo (marcas y clientes ficticios o genéricos, como en docs/design-system).
const DOC_TYPES: ZcOption<string>[] = [
  { value: 'dni', label: 'DNI', description: 'Documento nacional' }, { value: 'ce', label: 'Carné de extranjería' },
  { value: 'pas', label: 'Pasaporte' }, { value: 'ruc', label: 'RUC', description: 'Empresas' },
];
const CLIENTS: ZcOption<string>[] = [
  ['Interbank', 'Perú'], ['BCP', 'Perú'], ['BBVA', 'Perú'], ['Banco Pichincha', 'Ecuador'], ['Bancolombia', 'Colombia'], ['Entel', 'Chile'],
  ['Tigo', 'Bolivia'], ['Bimbo', 'México'], ['Falabella', 'Chile'], ['Claro', 'Perú'], ['Movistar', 'Perú'], ['Scotiabank', 'Perú'],
].map(([label, country], i) => ({ value: 'c' + i, label, description: country }));
const CATEGORIES: ZcOption<string>[] = ['Gastronomía', 'Experiencias', 'Tecnología', 'Moda', 'Viajes', 'Entretenimiento', 'Hogar', 'Salud y belleza', 'Deportes', 'Supermercados', 'Educación', 'Mascotas']
  .map(label => ({ value: label, label }));
const CITIES: ZcOption<string>[] = ([['pe', ['Lima', 'Arequipa', 'Trujillo']], ['ec', ['Quito', 'Guayaquil', 'Cuenca']], ['bo', ['La Paz', 'Santa Cruz', 'Cochabamba']],
  ['co', ['Bogotá', 'Medellín', 'Cali']], ['cl', ['Santiago', 'Valparaíso', 'Concepción']], ['mx', ['Ciudad de México', 'Monterrey', 'Guadalajara']]] as [CountryCode, string[]][])
  .flatMap(([cc, names]) => names.map(label => ({ value: cc + ':' + label, label, flag: cc, group: countryByCode(cc).name })));
const LOTE_STATES: ZcOption<string>[] = [
  { value: 'cre', label: 'Creado', icon: 's:add-circle' }, { value: 'act', label: 'Activado', icon: 's:check-circle' },
  { value: 'anu', label: 'Anulado', icon: 's:close-circle' }, { value: 'exp', label: 'Expirado', icon: 's:clock-circle' },
];
const COUNTRY_OPTIONS: ZcOption<CountryCode>[] = COUNTRIES.map(c => ({ value: c.code, label: c.name, flag: c.code, meta: c.currency }));
const SEARCH_DATA: ZcOption<string>[] = [
  ...['Navidad 2026', 'Bienvenida clientes', 'Cyber Wow', 'Día del Padre', 'Fiestas Patrias', 'Reconocimiento anual'].map(l => ({ value: 'camp:' + l, label: l, group: 'Campañas', icon: 's:flag' as const })),
  ...['Interbank', 'BCP', 'BBVA', 'Banco Pichincha', 'Bancolombia', 'Entel', 'Tigo', 'Bimbo'].map(l => ({ value: 'cli:' + l, label: l, group: 'Clientes', icon: 's:buildings-2' as const })),
  ...['Repsol', 'Falabella', 'Ripley', 'KFC', 'Starbucks', 'Pizza Hut', 'Bembos', 'Burger King', 'Cencosud', 'Comercial Li'].map(l => ({ value: 'mar:' + l, label: l, group: 'Marcas', icon: 's:shop-2' as const })),
  ...['#02829 Navidad 2026', '#02830 Bienvenida clientes', '#02835 Cyber Wow'].map(l => ({ value: 'lot:' + l, label: l, group: 'Lotes', icon: 's:box' as const })),
];

/**
 * Catálogo · moléculas de formulario (etapa 2). Replica las secciones m-select, m-auto, m-special y m-dates
 * de docs/design-system/index.html con formularios reactivos reales y validación por país.
 */
@Component({
  selector: 'zc-catalogo-form-molecules',
  imports: [
    InputDirective, RadioComponent, RadioGroupComponent, AudiencePickerComponent, ImageAssignComponent, LinkedLocationComponent, OverlayComponent, ReactiveFormsModule, ButtonDirective, IconComponent, FieldComponent, SelectComponent, AutocompleteComponent, PhoneFieldComponent, TaxIdFieldComponent,
    NumberFieldComponent, MoneyFieldComponent, TagsFieldComponent, DateFieldComponent, DateRangeComponent, DateStripComponent, DateTimeFieldComponent, TimeFieldComponent, DsSectionComponent, UbigeoSelectComponent, LocationPickerComponent, LegalSheetComponent, LegalConsentComponent, SupportSheetComponent, IntroSlidesComponent, DeleteAccountComponent, BulkImportComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid grid-cols-[minmax(0,1fr)] gap-12' },
  // Estilos de Leaflet solo en este chunk (carga diferida del catálogo), no en el bundle inicial.
  encapsulation: ViewEncapsulation.None,
  styleUrl: '../../../../projects/zonacards-ui/styles/geo-map.css',
  templateUrl: './form-molecules.section.html',
})
export class FormMoleculesSection {
  /** Secciones a dibujar (m-select, m-auto, m-special, m-dates); null = todas. */
  readonly parts = input<string[] | null>(null);
  show(id: string) { const p = this.parts(); return !p || p.includes(id); }
  private readonly toast = inject(ToastService);
  readonly district = signal<string | null>('150122');
  readonly located = signal<UbigeoDistrict | null>(null);
  readonly point = signal<ZcLatLng | null>(null);
  readonly legalOpen = signal<'terms' | 'privacy' | null>(null);
  readonly legalChecked = signal(false);
  readonly legalTried = signal(false);
  readonly termsDoc: LegalDocument = { title: 'Términos y condiciones', version: '2026.3', sections: [
    { title: '1. Uso de las gift cards', paragraphs: ['Las gift cards se canjean una sola vez y no son reembolsables.', 'El saldo no usado vence en la fecha indicada en cada código.'] },
    { title: '2. Tus datos', paragraphs: ['Usamos tu correo y tu teléfono solo para enviarte los códigos y avisarte de cambios.'] },
  ] };
  readonly privacyDoc: LegalDocument = { title: 'Política de privacidad', version: '2026.1', sections: [{ title: 'Qué guardamos', paragraphs: ['Guardamos el mínimo necesario para operar tu cuenta y cumplir la ley.'] }] };
  readonly supportOpen = signal(false);
  readonly support: SupportInfo = { hours: 'Lunes a viernes de 9:00 a 18:00', phone: '+5117008000', whatsapp: '+51900000099', email: 'soporte@zonacards.com', url: 'https://ayuda.zonacards.com' };
  readonly introSlides: IntroSlide[] = [
    { title: 'Regala en segundos', text: 'Elige un monto, escribe el correo y listo: la gift card llega al instante.', icon: 's:gift' },
    { title: 'Todo bajo control', text: 'Sigue cada envío, anula con aprobación y descarga tus reportes.', icon: 's:shield-check' },
    { title: 'Siempre contigo', text: 'Tus marcas favoritas en 6 países, desde un solo lugar.', icon: 's:global' },
  ];
  readonly introDone = signal(false);
  readonly importColumns: BulkColumn[] = [
    { key: 'email', title: 'Correo', type: 'email', required: true, maxLength: 120, help: 'Correo de quien recibe la gift card.', example: 'ana@empresa.com', aliases: ['email'] },
    { key: 'amount', title: 'Monto', type: 'integer', required: true, min: 10, max: 5000, help: 'Monto en soles, entero, entre 10 y 5000.', example: 100 },
    { key: 'expiry', title: 'Vence', type: 'date', help: 'AAAA-MM-DD o dd/mm/aaaa.', example: '2026-12-31' },
    { key: 'kind', title: 'Tipo', type: 'option', options: ['Regalo', 'Beneficio'], help: 'Regalo o Beneficio.', example: 'Regalo' },
  ];
  readonly importKey = (v: BulkValues) => String(v['email']);
  readonly imported = signal<BulkValues[] | null>(null);
  // Actualizar existentes: columnas con ID y los registros actuales.
  readonly updateColumns: BulkColumn[] = [
    { key: 'id', title: 'ID', type: 'integer', required: true, min: 1, help: 'El ID del registro; no lo cambies.', example: 1 },
    ...this.importColumns.map(c => ({ ...c, required: false })),
  ];
  readonly existingRecords: BulkValues[] = [
    { id: 1, email: 'ana@empresa.com', amount: 100, expiry: '2026-12-31', kind: 'Regalo' },
    { id: 2, email: 'luis@empresa.com', amount: 250, expiry: '2027-03-31', kind: 'Beneficio' },
    { id: 3, email: 'rosa@empresa.com', amount: 50, expiry: '2026-11-30', kind: 'Regalo' },
  ];
  readonly updated = signal<BulkValues[] | null>(null);
  // Imágenes por registro
  readonly imageTargets: ZcImageTarget[] = [
    { id: 125, name: 'Café Central' }, { id: 126, name: 'Café del Parque' }, { id: 300, name: 'Panadería Lima' }, { id: 410, name: 'Librería Sur', image: 'x' }, { id: 502, name: 'Farmacia Norte' },
  ];
  readonly savedImages = signal(0);
  onImagesSaved(list: ZcAssignedImage[]) { this.savedImages.update(n => n + list.length); }
  // Elegir un público
  readonly audienceGroups: AudienceGroup[] = [
    { id: 'gold', label: 'Clientes Gold', memberIds: ['c1', 'c2', 'c3', 'c4'] }, { id: 'nuevos', label: 'Clientes nuevos', memberIds: ['c3', 'c5', 'c6'] },
  ];
  readonly audienceKinds = [{ id: 'cli', label: 'Clientes' }, { id: 'col', label: 'Colaboradores' }];
  readonly audienceSearch = (q: string, kind: string | null): AudiencePerson[] => (kind === 'col' ? ['Ana Torres', 'Luis Pérez'] : ['Carla Ríos', 'Diego Vega', 'Elena Soto', 'Ana Torres']).filter(n => n.toLowerCase().includes(q.toLowerCase())).map((n, i) => ({ id: (kind ?? 'cli') + i + n, label: n }));
  readonly audience = signal<AudienceValue>(EMPTY_AUDIENCE);
  readonly citySelectedLinked = signal<string | null>('150122');
  readonly linkedPoint = signal<ZcLatLng | null>(null);
  exportDemoPdf() {
    const rows = [['Correo', 'Monto', 'Vence', 'Tipo'], ...(this.imported() ?? [{ email: 'ana@empresa.com', amount: 100, expiry: '2026-12-31', kind: 'Regalo' }]).map(v => [v['email'], 'S/ ' + Number(v['amount']).toLocaleString('es-PE', { minimumFractionDigits: 2 }), v['expiry'] ?? '', v['kind'] ?? ''])];
    downloadBlob(toPdf(rows, { title: 'Destinatarios importados', subtitle: 'Gift cards por enviar', notes: [`Filas: ${rows.length - 1}`], generated: 'Generado el ' + todayIso() }), MIME.pdf, exportFileName('destinatarios', 'pdf', todayIso()));
  }
  readonly delMasked = signal<string | null>(null);
  readonly delSending = signal(false);
  readonly delSubmitting = signal(false);
  readonly delError = signal<string | null>(null);
  readonly delRequest = signal<DeletionRequest | null>(null);
  delSendCode() { this.delSending.set(true); setTimeout(() => { this.delSending.set(false); this.delMasked.set('a•••@empresa.com'); }, 400); }
  delSubmit(v: DeletionSubmit) {
    this.delError.set(null); this.delSubmitting.set(true);
    setTimeout(() => {
      this.delSubmitting.set(false);
      if (v.code !== '123456') { this.delError.set('El código no es válido.'); return; }
      this.delRequest.set({ status: 'open', statusLabel: 'Pendiente', requestedAt: '2026-11-20T15:30:00-05:00' });
    }, 400);
  }
  delReset() { this.delRequest.set(null); this.delMasked.set(null); this.delError.set(null); }
  readonly mapCenter = computed<[number, number]>(() => { const l = this.located(); return l?.lat != null && l.lng != null ? [l.lat, l.lng] : [-12.0464, -77.0428]; });
  readonly docTypes = DOC_TYPES;
  readonly clients = CLIENTS;
  readonly categories = CATEGORIES;
  readonly cities = CITIES;
  readonly loteStates = LOTE_STATES;
  readonly countryOptions = COUNTRY_OPTIONS;
  readonly brands = SEARCH_DATA.filter(o => o.group === 'Marcas');

  // Select y combobox
  readonly docType = signal<unknown>(null);
  readonly client = signal<unknown>(null);
  readonly cats = signal<unknown>(['Gastronomía', 'Viajes']);
  readonly city = signal<unknown>(null);
  readonly citySel = signal<unknown>([]);
  readonly state = signal<unknown>('act');
  readonly states = signal<unknown>(['act']);
  readonly currency = signal<unknown>('pe');
  readonly tipoLote = new FormControl<string | null>(null, Validators.required);
  readonly tipoLoteError = fieldError(this.tipoLote, { required: 'Elige el tipo de lote.' });

  // Bottom sheet con selectores dentro (subpantalla en móvil)
  readonly sheetOpen = signal(false);
  readonly sheetCity = signal<unknown>(null);
  readonly sheetStates = signal<unknown>([]);
  readonly sheetDate = signal<string | null>(null);
  // Separación entre campos (reserve) y 2 o 3 opciones en tarjetas
  readonly reserveErr = signal(false);
  readonly shipping = signal<unknown>('now');
  // Ficha sobre ficha (SheetStack)
  readonly stack = new SheetStack<{ title: string; text: string }>();
  readonly cards = [{ title: 'Evento de primavera', text: 'Tiene 3 inscripciones.' }, { title: 'Inscripción de Ana', text: 'Entradas: 2. Estado: confirmada.' }, { title: 'Pago de Ana', text: 'S/ 120,00 con tarjeta.' }];
  clearSheet() { this.sheetCity.set(null); this.sheetStates.set([]); this.sheetDate.set(null); }

  // Autocomplete
  readonly globalSearch = (q: string) => new Promise<ZcOption<string>[]>(r => setTimeout(() => r(SEARCH_DATA.filter(o => o.label.toLowerCase().includes(q.toLowerCase()))), 400));
  onPick(p: AutocompletePick) {
    if (p.kind === 'create') this.toast.success('Marca creada', { text: `En la app, ${p.text} queda como borrador.` });
    else this.toast.info(p.kind === 'all' ? 'Buscar en todo' : 'Abrir', { text: p.text });
  }

  // Campos especiales (formulario reactivo con validación por país)
  readonly country = new FormControl<CountryCode>('pe', { nonNullable: true });
  readonly countryCode = toSignal(this.country.valueChanges, { initialValue: this.country.value });
  readonly special = new FormGroup({
    phone: new FormControl<PhoneValue>({ country: 'pe', number: '' }, { nonNullable: true, validators: [zcValidators.phone(), (c) => (c.value.number ? null : { required: true })] }),
    amount: new FormControl<number | null>(null, [Validators.required, zcValidators.amount({ country: () => this.country.value, min: 10, max: 5000 })]),
    qty: new FormControl<number | null>(500, Validators.required),
    taxId: new FormControl('', [Validators.required, zcValidators.taxId(() => this.country.value)]),
    mails: new FormControl<string[]>(['ana@interbank.pe', 'finanzas@interbank'], { nonNullable: true, validators: zcValidators.emails(5) }),
  });
  readonly phoneError = fieldError(this.special.controls.phone, { required: 'Ingresa el número de WhatsApp.' });
  readonly amountError = fieldError(this.special.controls.amount, { required: 'Ingresa el monto.' });
  readonly qtyError = fieldError(this.special.controls.qty, { required: 'Ingresa la cantidad.' });
  readonly taxIdError = fieldError(this.special.controls.taxId);
  readonly mailsError = fieldError(this.special.controls.mails);
  readonly taxIdHint = computed(() => countryByCode(this.countryCode()).taxIdHint);
  readonly amountHint = computed(() => `Entre 10 y 5000. ${countryByCode(this.countryCode()).decimals ? 'Con' : 'Sin'} decimales en ${countryByCode(this.countryCode()).currency}.`);
  validateSpecial() { this.special.markAllAsTouched(); }

  // Fechas y horas
  readonly today = todayIso();
  readonly maxExpiry = addDays(this.today, 730);
  readonly envio = signal<string | null>(null);
  readonly reserva = signal<DateRangeValue | null>(null);
  readonly entrega = signal<string | null>(null);
  /** Ejemplo de fechas no disponibles: los domingos. */
  readonly sinDomingos = (d: string) => new Date(d + 'T00:00:00Z').getUTCDay() === 0;
  readonly dates = new FormGroup({
    expiry: new FormControl<string | null>(null, [Validators.required, zcValidators.date({ min: this.today, max: this.maxExpiry })]),
    period: new FormControl<DateRangeValue | null>(this.last30(), zcValidators.dateRange(366)),
    from: new FormControl<string | null>('09:00', [Validators.required, zcValidators.time()]),
    to: new FormControl<string | null>('18:00', [Validators.required, zcValidators.time()]),
    issued: new FormControl<string | null>({ value: addDays(this.today, -12), disabled: true }),
  }, { validators: zcValidators.timeRange('from', 'to') });
  readonly expiryError = fieldError(this.dates.controls.expiry, { required: 'Ingresa la fecha de vencimiento.' });
  readonly periodError = fieldError(this.dates.controls.period);
  private readonly fromError = fieldError(this.dates.controls.from, { required: 'Ingresa la hora de inicio.' });
  private readonly toError = fieldError(this.dates.controls.to, { required: 'Ingresa la hora de fin.' });
  readonly windowError = computed(() => this.fromError() ?? this.toError());
  validateDates() { this.dates.markAllAsTouched(); }

  /** P8 · fechas que no pueden haber pasado: una campaña que se edita (inicio ya guardado hace 20 días) con fin ordenado y un envío con hora. */
  readonly savedStart = addDays(this.today, -20);
  readonly savedSend = `${addDays(this.today, -2)}T09:00`;
  readonly campaign = new FormGroup({
    start: new FormControl<string | null>(this.savedStart, [Validators.required, zcValidators.date({ min: () => todayIso(), keep: this.savedStart })]),
    end: new FormControl<string | null>(addDays(this.today, 30), [Validators.required, zcValidators.date({ min: () => todayIso() })]),
    send: new FormControl<string | null>(this.savedSend, [Validators.required, zcValidators.datetime({ min: () => nowLocal(), keep: this.savedSend })]),
  }, { validators: zcValidators.dateOrder('start', 'end') });
  readonly startError = fieldError(this.campaign.controls.start, { required: 'Ingresa la fecha de inicio.' });
  readonly endError = fieldError(this.campaign.controls.end, { required: 'Ingresa la fecha de fin.' });
  readonly sendError = fieldError(this.campaign.controls.send, { required: 'Elige la fecha y la hora del envío.' });
  private readonly campaignStart = toSignal(this.campaign.controls.start.valueChanges, { initialValue: this.campaign.controls.start.value });
  /** El fin no ofrece días anteriores al inicio elegido (ni a hoy). */
  readonly endMin = computed(() => { const s = this.campaignStart(); return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && s > this.today ? s : this.today; });
  validateCampaign() { this.campaign.markAllAsTouched(); }
  private last30(): DateRangeValue { const [from, to] = presetRange('ult30', todayIso())!; return { from, to, preset: 'ult30' }; }

  constructor() {
    // Como index.html: el correo inválido precargado muestra su error desde el inicio.
    this.special.controls.mails.markAsTouched();
  }

}
