public class AppointmentTriggerHandler {

    public static void beforeInsert(List<Appointment__c> appointments) {

        AppointmentService.validateAppointments(appointments);

    }

}