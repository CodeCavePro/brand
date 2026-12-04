<script setup lang="ts">
import GlowButton from "../GlowButton.vue";
import InputText from "../InputText.vue";
import Checkbox from "../Checkbox.vue";
import Radio from "../Radio.vue";
import TextField from "../TextField.vue";
import { computed, ref, watch } from "vue";
import SuccessIcon from "../../assets/icons/success-icon.vue";
import CloseIcon from "../../assets/icons/close-icon.vue";
import gsap from "gsap";
import type {
  ContactFormDefinition,
  ContactFormValues,
  CrmSubmitResult,
  ICrmFormClient,
} from "../../lib/crm/types";
import { isCorrectEmailFormat, normalizeLinkedInPage } from "@helpers/form-validator.ts";
import { formatMessage, useBrandMessages } from "../../lib/i18n/messages.ts";

/* This component knows nothing about HubSpot, or about any other CRM. It is
 * handed the labels to render and something that can accept a submission; who
 * that something talks to is the caller's business. See lib/crm/types.ts. */
const props = defineProps<{
  definition: ContactFormDefinition
  client: ICrmFormClient
}>()

const messages = useBrandMessages()

const emit = defineEmits<{
  (e: 'submit', values: ContactFormValues): void
  (e: 'submitted', result: CrmSubmitResult): void
}>()

interface FormField<T = string> {
  value: T
  error: string
  label: string
  placeholder?: string
  required: boolean
  maxLength?: number
}

const createFormField = <T,>(name: keyof ContactFormDefinition, value: T): FormField<T> => {
  const spec = props.definition[name]
  const fallback = (messages.contactForm as unknown as Record<string, string | undefined>)[`${name}Placeholder`]

  return {
    value,
    error: '',
    label: spec.label,
    placeholder: spec.placeholder || fallback,
    required: spec.required,
    ...(spec.maxLength === undefined ? {} : { maxLength: spec.maxLength }),
  }
}

const formData = ref({
  email: createFormField('email', ''),
  firstName: createFormField('firstName', ''),
  lastName: createFormField('lastName', ''),
  companyName: createFormField('companyName', ''),
  linkedinCompanyPage: createFormField('linkedinCompanyPage', ''),
  services: createFormField('services', ''),
  description: createFormField('description', ''),

  consentToProcess: {
    value: false,
    error: '',
    label: props.definition.consentToProcess.label,
    required: props.definition.consentToProcess.required,
  },

  communicationConsent: {
    value: false,
    error: '',
    label: props.definition.communicationConsent.label,
    required: props.definition.communicationConsent.required,
  },
})
const formRef = ref<HTMLFormElement | null>(null)

const services = computed(() => props.definition.services.options ?? [])

const validateForm = () => {
  resetErrorMessages();
  let isValid = validateRequiredFields();

  let description = formData.value.description;
  let email = formData.value.email;
  let linkedInPage = formData.value.linkedinCompanyPage;

  if (email.value !== '' && !isCorrectEmailFormat(email.value)) {
    email.error = messages.contactForm.invalidEmail
    isValid = false
  }
  if (linkedInPage.value.trim() !== '') {
    const normalized = normalizeLinkedInPage(linkedInPage.value)
    if (normalized === null) {
      linkedInPage.error = messages.contactForm.invalidLinkedIn
      isValid = false
    } else {
      linkedInPage.value = normalized
    }
  }
  if (description.maxLength !== undefined && description.value.length > description.maxLength) {
    description.error = formatMessage(messages.contactForm.tooLong, { max: description.maxLength })
    isValid = false
  }

  return isValid
}

const resetErrorMessages = () => Object.values(formData.value).forEach(field => field.error = '');

const validateRequiredFields = () => {
  let isValid = true

  Object.values(formData.value).forEach(field => {
    const isEmpty = field.value === '' || field.value === false

    if (field.required && isEmpty) {
      field.error = messages.contactForm.required
      isValid = false
    } else {
      field.error = ''
    }
  })

  return isValid
}

const resetForm = () => {
  formData.value.email.value = '';
  formData.value.firstName.value = '';
  formData.value.lastName.value = '';
  formData.value.companyName.value = '';
  formData.value.linkedinCompanyPage.value = '';
  formData.value.description.value = '';
  formData.value.services.value = '';

  formData.value.consentToProcess.value = false;
  formData.value.communicationConsent.value = false;
}

const currentValues = (): ContactFormValues => ({
  email: formData.value.email.value,
  firstName: formData.value.firstName.value,
  lastName: formData.value.lastName.value,
  companyName: formData.value.companyName.value,
  linkedinCompanyPage: formData.value.linkedinCompanyPage.value,
  services: formData.value.services.value,
  description: formData.value.description.value,
  consentToProcess: formData.value.consentToProcess.value,
  communicationConsent: formData.value.communicationConsent.value,
})

const isSubmitting = ref(false)
const isFormSubmitted = ref(false)
const submitContactsForm = async () => {
  if (isSubmitting.value || !validateForm()) {

    formRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    formRef.value?.focus();
    return
  }

  const values = currentValues()
  emit('submit', values)

  isSubmitting.value = true
  try {
    const result = await props.client.submit(values)

    if (result.ok) {
      isFormSubmitted.value = true
      resetForm()
      showAlert('success')
    } else {
      showAlert('error')
    }

    emit('submitted', result)
  } finally {
    isSubmitting.value = false
  }
}

const alertKind = ref<'success' | 'error' | null>(null)
const isAlertVisible = computed(() => alertKind.value !== null)

const ALERT_TEXT = {
  success: messages.contactForm.sent,
  error: messages.contactForm.notSent,
} as const

const showAlert = (kind: 'success' | 'error') => {
  if (alertKind.value !== null) return

  alertKind.value = kind
  setTimeout(() => {
    alertKind.value = null
  }, 10000)
}

watch(isAlertVisible, () => {
  gsap.timeline()
    .from('.form-alert', {
      x: 120,
      duration: 0.5,
    })
})

const validateField = (field) => {
  if (isFormSubmitted.value) {
    field.error = ''
    return
  }

  if (field.required && !field.value) {
    field.error = messages.contactForm.required
    return
  }

  field.error = ''
}

const fields = [
  'email',
  'firstName',
  'companyName',
  'linkedinCompanyPage',
  'consentToProcess'
]

fields.forEach((key) => {
  watch(
    () => formData.value[key].value,
    (value) => {
      if (isFormSubmitted.value && value) {
        isFormSubmitted.value = false
      }

      validateField(formData.value[key])
    }
  )
})

/* What each field refuses as it is typed. A letter includes its combining
 * marks (\p{M}), and a name keeps its hyphen, apostrophe and period, so
 * "Anne-Marie O'Neil Jr." survives. A company name also keeps the punctuation
 * legal names are written with: the quotes of ООО «Ромашка», and commas,
 * parentheses, slashes and plus signs. Both used to allow letters and spaces
 * alone. */
const companyNamePattern = /[^\p{L}\p{M}\p{N} &.,'’"«»„“”()+\/!-]/u;
const namePattern = /[^\p{L}\p{M} .'’-]/u;

const createSanitizer = (pattern) => {
  return (value) => value.replace(pattern, '');
};

const sanitizeCompanyName = createSanitizer(companyNamePattern);
const sanitizeName = createSanitizer(namePattern);

const preventInvalidInput = (event, pattern) => {
  if (event.data && pattern.test(event.data)) {
    event.preventDefault();
  }
};

</script>

<template>
  <form ref="formRef" class="flex flex-col gap-14 relative" novalidate>
    <div class="space-y-5">
      <fieldset class="space-y-2">
        <InputText id="email" v-model="formData.email.value" :isRequired=formData.email.required :label=formData.email.label type="email" :isError="!!formData.email.error" :errorMessage="formData.email.error" :placeholder="formData.email.placeholder ?? ''" autocomplete="email" />
        <div class="flex flex-col xl:flex-row gap-2">
          <InputText id="firstname" v-model="formData.firstName.value" @beforeinput="event => preventInvalidInput(event, namePattern)" @update:model-value="value => { formData.firstName.value = sanitizeName(value) }" :isRequired="formData.firstName.required" :label="formData.firstName.label" type="text" :isError="!!formData.firstName.error" :errorMessage="formData.firstName.error" :placeholder="formData.firstName.placeholder ?? ''" autocomplete="given-name" />
          <InputText id="lastname" v-model="formData.lastName.value" @beforeinput="event => preventInvalidInput(event, namePattern)" @update:model-value="value => { formData.lastName.value = sanitizeName(value) }" :isRequired="formData.lastName.required" :label="formData.lastName.label" type="text" :isError="!!formData.lastName.error" :errorMessage="formData.lastName.error" :placeholder="formData.lastName.placeholder ?? ''" autocomplete="family-name" />
        </div>
        <div class="flex flex-col xl:flex-row gap-2">
          <InputText id="companyName" v-model="formData.companyName.value" @beforeinput="event => preventInvalidInput(event, companyNamePattern)" @update:model-value="value => { formData.companyName.value = sanitizeCompanyName(value) }" :isRequired="formData.companyName.required" :label="formData.companyName.label" type="text" :isError="!!formData.companyName.error" :errorMessage="formData.companyName.error" :placeholder="formData.companyName.placeholder ?? ''" />
          <InputText id="linkedinCompanyPage" v-model="formData.linkedinCompanyPage.value" :isRequired=formData.linkedinCompanyPage.required :label=formData.linkedinCompanyPage.label type="text" :isError="!!formData.linkedinCompanyPage.error" :errorMessage="formData.linkedinCompanyPage.error" :placeholder="formData.linkedinCompanyPage.placeholder ?? ''" />
        </div>
      </fieldset>
      <fieldset class="space-y-3">
        <legend class="pl-3 text-sm text-heading font-bold">{{ formData.services.label }}</legend>
        <div class="flex flex-wrap gap-2">
          <Radio v-for="item in services" :key="item.id" :id="item.id" :label="item.label" v-model="formData.services.value" name="services" />
        </div>
      </fieldset>
      <fieldset class="space-y-3">
        <TextField id="project" v-model="formData.description.value" :isRequired=formData.description.required :label=formData.description.label :isError="!!formData.description.error" :errorMessage="formData.description.error" :placeholder="formData.description.placeholder ?? ''" />
      </fieldset>
      <div class="space-y-2">
        <Checkbox id="privacy" v-model="formData.consentToProcess.value" :label="formData.consentToProcess.label" :isRequired="formData.consentToProcess.required" :isError="!!formData.consentToProcess.error" />
        <Checkbox id="promotions" v-model="formData.communicationConsent.value" :label="formData.communicationConsent.label" :isRequired="formData.communicationConsent.required" :isError="!!formData.communicationConsent.error" />
      </div>
    </div>
    <GlowButton @click="submitContactsForm" :title="messages.contactForm.submit" class="self-center lg:self-start" />
  </form>
  <div v-show="isAlertVisible" class="border border-action group absolute bottom-19.25 md:fixed z-350 left-1/2 -translate-x-1/2 md:top-40 form-alert flex gap-2 md:gap-8 items-center justify-between w-full h-fit max-w-139 bg-surface-secondary p-4 md:px-6 md:py-2.5 rounded-3xl">
    <div v-if="alertKind === 'success'" class="w-8 h-8">
      <component :is="SuccessIcon" class="w-8 h-8" />
    </div>
    <p class="text-sm md:text-lg font-bold text-heading md:max-w-sm ">
      {{ alertKind ? ALERT_TEXT[alertKind] : '' }}
    </p>
    <button @click="alertKind = null" :aria-label="messages.contactForm.closeAlert" class="group-hover:text-action text-heading transition-colors cursor-pointer">
      <component :is="CloseIcon" />
    </button>
  </div>
</template>

<style scoped>
.form-alert {
  box-shadow: 0 -34px 40px 0 #2814701A,
    0 -10px 24px 0 #2814701A,
    0 -6px 6px 0 #28147014;
}
</style>
