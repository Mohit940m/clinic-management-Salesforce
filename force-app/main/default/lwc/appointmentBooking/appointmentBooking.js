import { LightningElement, track, wire } from 'lwc';
import getDoctors from '@salesforce/apex/AppointmentController.getDoctors';
import getPatients from '@salesforce/apex/AppointmentController.getPatients';
import bookAppointment from '@salesforce/apex/AppointmentController.bookAppointment';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class AppointmentBooking extends LightningElement {
    @track patientOptions = [];
    @track doctorOptions = [];
    @track timeSlotOptions = [];
    
    @track selectedPatientId = '';
    @track selectedDoctorId = '';
    @track appointmentDate = '';
    @track appointmentTime = '';
    @track notes = '';
    
    @track selectedDoctorDetails = {};
    @track showDoctorDetails = false;
    
    @track errorMessage = '';
    @track successMessage = '';
    @track isLoading = false;
    
    minDate = '';

    connectedCallback() {
        // Set minimum date to today
        const today = new Date();
        this.minDate = today.toISOString().split('T')[0];
        
        // Initialize time slots
        this.initializeTimeSlots();
        
        // Load doctors and patients
        this.loadDoctors();
        this.loadPatients();
    }

    initializeTimeSlots() {
        const slots = [];
        const startHour = 9; // 9 AM
        const endHour = 17; // 5 PM
        
        for (let hour = startHour; hour < endHour; hour++) {
            for (let minute = 0; minute < 60; minute += 15) {
                const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
                const displayTime = this.formatTime(hour, minute);
                slots.push({ label: displayTime, value: time });
            }
        }
        
        this.timeSlotOptions = slots;
    }

    formatTime(hour, minute) {
        const period = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour > 12 ? hour - 12 : (hour === 0 ? 12 : hour);
        return `${displayHour}:${minute.toString().padStart(2, '0')} ${period}`;
    }

    loadDoctors() {
        getDoctors()
            .then(result => {
                this.doctorOptions = result.map(doctor => {
                    return {
                        label: `Dr. ${doctor.Doctor_Name__c} - ${doctor.Specialization__c}`,
                        value: doctor.Id,
                        specialization: doctor.Specialization__c,
                        experience: doctor.Experience__c,
                        fees: doctor.Fees__c,
                        availability: doctor.Availability__c
                    };
                });
            })
            .catch(error => {
                this.showError('Error loading doctors: ' + this.getErrorMessage(error));
            });
    }

    loadPatients() {
        getPatients()
            .then(result => {
                this.patientOptions = result.map(patient => {
                    return {
                        label: `${patient.Name} - Age: ${patient.Age__c || 'N/A'}`,
                        value: patient.Id
                    };
                });
            })
            .catch(error => {
                this.showError('Error loading patients: ' + this.getErrorMessage(error));
            });
    }

    handlePatientChange(event) {
        this.selectedPatientId = event.detail.value;
        this.clearMessages();
    }

    handleDoctorChange(event) {
        this.selectedDoctorId = event.detail.value;
        this.clearMessages();
        
        // Show doctor details
        const selectedDoctor = this.doctorOptions.find(doc => doc.value === this.selectedDoctorId);
        if (selectedDoctor) {
            this.selectedDoctorDetails = {
                specialization: selectedDoctor.specialization,
                experience: selectedDoctor.experience,
                fees: selectedDoctor.fees,
                availability: selectedDoctor.availability
            };
            this.showDoctorDetails = true;
        } else {
            this.showDoctorDetails = false;
        }
    }

    handleDateChange(event) {
        this.appointmentDate = event.detail.value;
        this.clearMessages();
    }

    handleTimeChange(event) {
        this.appointmentTime = event.detail.value;
        this.clearMessages();
    }

    handleNotesChange(event) {
        this.notes = event.detail.value;
    }

    handleBookAppointment() {
        // Clear previous messages
        this.clearMessages();
        
        // Validate inputs
        if (!this.validateInputs()) {
            return;
        }
        
        this.isLoading = true;
        
        const appointmentData = {
            patientId: this.selectedPatientId,
            doctorId: this.selectedDoctorId,
            appointmentDate: this.appointmentDate,
            appointmentTime: this.appointmentTime,
            notes: this.notes
        };
        
        bookAppointment({ appointmentData: JSON.stringify(appointmentData) })
            .then(result => {
                this.isLoading = false;
                this.successMessage = 'Appointment booked successfully!';
                
                // Show toast notification
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Success',
                        message: 'Appointment has been booked successfully',
                        variant: 'success',
                        mode: 'dismissable'
                    })
                );
                
                // Reset form after 2 seconds
                setTimeout(() => {
                    this.handleReset();
                }, 2000);
            })
            .catch(error => {
                this.isLoading = false;
                const errorMessage = this.getErrorMessage(error);
                this.showError(errorMessage);
                
                // Show detailed toast notification with the actual error
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Booking Failed',
                        message: errorMessage,
                        variant: 'error',
                        mode: 'sticky'
                    })
                );
            });
    }

    handleReset() {
        this.selectedPatientId = '';
        this.selectedDoctorId = '';
        this.appointmentDate = '';
        this.appointmentTime = '';
        this.notes = '';
        this.showDoctorDetails = false;
        this.clearMessages();
    }

    validateInputs() {
        if (!this.selectedPatientId) {
            this.showError('Please select a patient');
            return false;
        }
        
        if (!this.selectedDoctorId) {
            this.showError('Please select a doctor');
            return false;
        }
        
        if (!this.appointmentDate) {
            this.showError('Please select an appointment date');
            return false;
        }
        
        if (!this.appointmentTime) {
            this.showError('Please select an appointment time');
            return false;
        }
        
        // Validate date is not in the past
        const selectedDate = new Date(this.appointmentDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (selectedDate < today) {
            this.showError('Appointment date cannot be in the past');
            return false;
        }
        
        return true;
    }

    showError(message) {
        this.errorMessage = message;
        this.successMessage = '';
    }

    clearMessages() {
        this.errorMessage = '';
        this.successMessage = '';
    }

    getErrorMessage(error) {
        let errorMessage = '';
        
        // Handle different error structures
        if (error.body) {
            // DML exception with field errors
            if (error.body.output && error.body.output.fieldErrors) {
                const fieldErrors = error.body.output.fieldErrors;
                const errorMessages = [];
                Object.keys(fieldErrors).forEach(field => {
                    fieldErrors[field].forEach(err => {
                        errorMessages.push(err.message);
                    });
                });
                if (errorMessages.length > 0) {
                    errorMessage = errorMessages.join(' ');
                }
            }
            // Standard error message
            if (!errorMessage && error.body.message) {
                errorMessage = error.body.message;
            }
            // Page level errors
            if (!errorMessage && error.body.pageErrors && error.body.pageErrors.length > 0) {
                errorMessage = error.body.pageErrors.map(e => e.message).join(' ');
            }
        }
        
        // Fallback to error.message
        if (!errorMessage && error.message) {
            errorMessage = error.message;
        }
        
        // Clean up the error message - remove system information
        if (errorMessage) {
            // Remove "Error booking appointment: " prefix if present
            errorMessage = errorMessage.replace(/^Error booking appointment:\s*/i, '');
            
            // Remove "Insert failed. First exception on row 0; first error: FIELD_CUSTOM_VALIDATION_EXCEPTION, "
            errorMessage = errorMessage.replace(/Insert failed\.\s*First exception on row \d+;\s*first error:\s*[A-Z_]+,\s*/i, '');
            
            // Remove trailing ": []" or similar patterns
            errorMessage = errorMessage.replace(/:\s*\[\]?\s*$/i, '');
            
            // Trim any extra whitespace
            errorMessage = errorMessage.trim();
        }
        
        return errorMessage || 'An unexpected error occurred. Please try again.';
    }
}