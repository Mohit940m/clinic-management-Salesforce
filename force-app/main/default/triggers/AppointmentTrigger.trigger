trigger AppointmentTrigger on Appointment__c (before insert) {

    if(Trigger.isBefore && Trigger.isInsert) {
        AppointmentTriggerHandler.beforeInsert(Trigger.new);
    }

}