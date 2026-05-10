public class AppointmentService {

    public static void validateAppointments(List<Appointment__c> appointments) {

        for(Appointment__c app : appointments) {
            
            DateTime now = System.now();
            DateTime appointmentDateTime = app.Appointment_Time__c;

            // Validate appointment is not in the past
            if(appointmentDateTime < now) {
                app.addError('Appointment time cannot be in the past. Please select a future date and time.');
            }
            
            // Check if appointment is for today
            Date appointmentDate = appointmentDateTime.date();
            Date today = now.date();
            
            if(appointmentDate == today) {
                // For same-day bookings, require at least 1 hour buffer
                DateTime minimumTime = now.addHours(1);
                if(appointmentDateTime < minimumTime) {
                    app.addError('For same-day appointments, booking must be at least 1 hour from now. Please select a later time slot.');
                }
            }

            // Check for conflicting appointments with the same doctor
            List<Appointment__c> existingAppointments = [
                SELECT Id, Appointment_Time__c
                FROM Appointment__c
                WHERE Doctor__c = :app.Doctor__c
                AND Appointment_Time__c = :app.Appointment_Time__c
                AND Id != :app.Id
                AND Status__c != 'Cancelled'
                LIMIT 1
            ];

            if(!existingAppointments.isEmpty()) {
                app.addError('This doctor already has an appointment at this time. Please select a different time slot or doctor.');
            }

        }

    }

}
