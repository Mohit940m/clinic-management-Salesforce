public class AppointmentService {

    public static void validateAppointments(List<Appointment__c> appointments) {

        for(Appointment__c app : appointments) {

            if(app.Appointment_Time__c < System.now()) {
                app.addError('Appointment time cannot be in the past.');
            }

            List<Appointment__c> existingAppointments = [

                SELECT Id
                FROM Appointment__c
                WHERE Doctor__c = :app.Doctor__c
                AND Appointment_Time__c = :app.Appointment_Time__c
                LIMIT 1

            ];

            if(!existingAppointments.isEmpty()) {
                app.addError('This doctor already has an appointment in this time slot.');
            }

        }

    }

}